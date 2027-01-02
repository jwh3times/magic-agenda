// @vitest-environment node
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import config from '../cloudflare.config'

/**
 * Which hosts tell search engines to stay away (#865). Cloudflare adds `X-Robots-Tag: noindex` to a
 * preview on workers.dev but not to one on a custom domain, so `public/_headers` does it.
 *
 * The dangerous mistake is the other way round: a rule that also matches production takes the site
 * out of search, and nothing on the page shows it. So the rule is run through Cloudflare's own
 * simulator, which decides which hosts a pattern matches, and the hosts come from
 * `cloudflare.config.ts`, so a production domain added there is checked without editing this file.
 * `tests/e2e/preview.spec.ts` asserts the header a real preview was served with.
 */

interface Simulator {
  ready: Promise<URL>
  dispatchFetch(
    url: string,
  ): Promise<{ status: number; headers: Headers; arrayBuffer(): Promise<ArrayBuffer> }>
  dispose(): Promise<void>
}

const root = fileURLToPath(new URL('..', import.meta.url))

type Domain = string | { hostname: string; production?: boolean; previews?: boolean }
const { worker } = config as { worker: { assets: object; domains: Domain[] } }
const domains = worker.domains.map((domain) =>
  typeof domain === 'string' ? { hostname: domain, production: true, previews: false } : domain,
)
const production = domains.filter((d) => d.production !== false).map((d) => d.hostname)
const previewDomains = domains.filter((d) => d.previews).map((d) => d.hostname)

/** A page, a hard load of a route with no file of its own, and a build asset. */
const PATHS = ['/', '/settings', '/assets/app.js']

let directory: string
let server: Simulator

beforeAll(async () => {
  directory = mkdtempSync(path.join(tmpdir(), 'ma-robots-'))
  const assets = path.join(directory, 'dist')
  mkdirSync(path.join(assets, 'assets'), { recursive: true })
  writeFileSync(path.join(assets, 'index.html'), '<div id="root"></div>')
  writeFileSync(path.join(assets, 'assets', 'app.js'), '')
  copyFileSync(path.join(root, 'public', '_headers'), path.join(assets, '_headers'))

  // The simulator keeps a registry in the user's config folder unless it is sent elsewhere.
  process.env.XDG_CONFIG_HOME ??= path.join(directory, 'xdg')

  // `cf`'s own copy, as in scripts/serve-worker.mjs: a direct dependency could drift from it.
  const fromCf = createRequire(createRequire(import.meta.url).resolve('cf/package.json'))
  const { Miniflare } = (await import(pathToFileURL(fromCf.resolve('miniflare')).href)) as {
    Miniflare: new (options: object) => Simulator
  }
  server = new Miniflare({
    workers: [
      {
        config: {
          ...worker,
          assets: { ...worker.assets, directory: assets },
          // The simulator insists on a module, and serve-worker.mjs gives it the same one.
          manifest: {
            mainModule: 'index.js',
            modules: {
              'index.js': {
                type: 'esm',
                contents:
                  'export default { fetch: () => new Response("No asset answered", { status: 500 }) }',
              },
            },
          },
        },
      },
    ],
  })
  await server.ready
}, 60_000)

afterAll(async () => {
  await server?.dispose()
  rmSync(directory, { recursive: true, force: true })
})

/** What each address answered with, by address, so a failure names every wrong one. */
async function answers(hosts: string[]) {
  const found: Record<string, { status: number; frame: string | null; robots: string | null }> = {}
  for (const host of hosts) {
    for (const at of PATHS) {
      const response = await server.dispatchFetch(`https://${host}${at}`)
      await response.arrayBuffer()
      found[host + at] = {
        status: response.status,
        frame: response.headers.get('x-frame-options'),
        robots: response.headers.get('x-robots-tag'),
      }
    }
  }
  return found
}

/**
 * The same answer from every address. X-Frame-Options is on every response, so its absence means the
 * headers file was not applied at all, and a missing X-Robots-Tag would prove nothing.
 */
const everywhere = (hosts: string[], robots: string | null) =>
  Object.fromEntries(
    hosts.flatMap((host) =>
      PATHS.map((at) => [host + at, { status: 200, frame: 'DENY', robots }] as const),
    ),
  )

describe('X-Robots-Tag, by host', () => {
  it('reads both kinds of host from the Worker config', () => {
    expect(production).toContain('magicagenda.app')
    expect(previewDomains).toEqual(['preview.magicagenda.app'])
  })

  it('is never sent by a production host', async () => {
    expect(await answers(production)).toEqual(everywhere(production, null))
  })

  it('is set only by the rule for previews, so no single page of production can carry it', () => {
    // The requests above sample a few paths. A rule for one page, such as /privacy, would pass them.
    // Cloudflare ignores indentation: a line is a path if it starts with `/` or a scheme, and
    // otherwise a header of the path above it. So lines are told apart the same way here.
    let pattern = ''
    const patterns: string[] = []
    for (const raw of readFileSync(path.join(root, 'public', '_headers'), 'utf8').split('\n')) {
      const line = raw.trim()
      if (/^(\S+:\/\/|\/)/.test(line)) pattern = line
      else if (/^x-robots-tag\s*:/i.test(line)) patterns.push(pattern)
    }
    expect(patterns).toEqual(previewDomains.map((domain) => `https://:preview.${domain}/*`))
  })

  it('is noindex on every preview, for its pages and its assets', async () => {
    // A deployment's address and its branch's: both serve the preview.
    const previews = previewDomains.flatMap((d) => [`2c260a39.${d}`, `feat-865-sign-in.${d}`])
    expect(await answers(previews)).toEqual(everywhere(previews, 'noindex'))
  })
})
