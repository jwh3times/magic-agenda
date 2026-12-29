import { readFileSync, existsSync } from 'node:fs'
import http, { type IncomingMessage, type ServerResponse } from 'node:http'
import { createRequire } from 'node:module'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { expect, test, type Page } from '@playwright/test'

/**
 * Repeatable browser rehearsal of moving magicagenda.app from Cloudflare Pages to the Cloudflare
 * Worker (#867).
 *
 * One origin (http://127.0.0.1:41301) serves the app in Cloudflare Pages mode first:
 *   - `/index.html` responds with `308 -> /` (the real Pages redirect that #284 guards against);
 *   - response headers come from `public/_headers`;
 *   - missing paths answer with the HTML shell and `200` (SPA fallback, #861);
 *   - `index.html` and `/sw.js` carry a distinct Pages rehearsal marker so switching to the Worker
 *     produces a byte-different `/sw.js` and a distinguishable shell.
 *
 * Mid-test, the same origin switches in-place to the real Miniflare Worker built from
 * `.cloudflare/output/v1/workers/default` (`npm run build && npm run worker:check`).
 */

const PORT = 41301
const ORIGIN = `http://127.0.0.1:${PORT}`
const LANDING = 'Your week, on sticky notes.'
const PAGES_META = '<meta name="x-cutover-host" content="pages">'
const PAGES_SW_MARKER = '\n/* cutover-rehearsal-host: pages */\n'

const root = fileURLToPath(new URL('../..', import.meta.url))
const distDir = path.join(root, 'dist')
const workerOutputDir = path.join(root, '.cloudflare', 'output', 'v1', 'workers', 'default')

const MIME_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
}

function parseSiteWideHeaders(headersPath: string): Record<string, string> {
  const headers: Record<string, string> = {}
  const lines = readFileSync(headersPath, 'utf8').split(/\r?\n/)
  let inWildcard = false
  for (const line of lines) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#')) continue
    if (!line.startsWith(' ') && !line.startsWith('\t')) {
      inWildcard = trimmed === '/*'
      continue
    }
    if (!inWildcard) continue
    const colon = trimmed.indexOf(':')
    if (colon === -1) continue
    const key = trimmed.slice(0, colon).trim()
    const value = trimmed.slice(colon + 1).trim()
    headers[key] = value
  }
  return headers
}

type HostMode = 'pages' | 'worker'

interface Switchboard {
  setMode: (next: HostMode) => void
  close: () => Promise<void>
}

interface MiniflareLike {
  ready: Promise<unknown>
  dispatchFetch: (
    url: string,
    init?: { method?: string; headers?: Record<string, string> },
  ) => Promise<Response>
  dispose: () => Promise<void>
}

async function startSwitchboard(): Promise<Switchboard> {
  const workerConfigPath = path.join(workerOutputDir, 'worker.config.json')
  if (!existsSync(workerConfigPath)) {
    throw new Error(
      'Missing .cloudflare/output/v1/workers/default/worker.config.json — run `npm run build && npm run worker:check` first.',
    )
  }

  const workerConfig = JSON.parse(readFileSync(workerConfigPath, 'utf8')) as {
    assets?: Record<string, unknown>
    [key: string]: unknown
  }

  // Keep Miniflare's dev-registry inside the git-ignored .cloudflare/ directory so the rehearsal
  // never writes outside the workspace.
  process.env.XDG_CONFIG_HOME ??= path.join(root, '.cloudflare', 'xdg')

  // Same Miniflare copy `cf` ships (scripts/serve-worker.mjs).
  const fromCf = createRequire(createRequire(import.meta.url).resolve('cf/package.json'))
  const miniflareModule = (await import(pathToFileURL(fromCf.resolve('miniflare')).href)) as {
    Miniflare: new (options: Record<string, unknown>) => MiniflareLike
  }

  const miniflare = new miniflareModule.Miniflare({
    workers: [
      {
        config: {
          ...workerConfig,
          assets: { ...workerConfig.assets, directory: path.join(workerOutputDir, 'assets') },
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
  await miniflare.ready

  const siteHeaders = parseSiteWideHeaders(path.join(root, 'public', '_headers'))
  const rawIndexHtml = readFileSync(path.join(distDir, 'index.html'), 'utf8')
  const pagesIndexHtml = rawIndexHtml.replace('</head>', `${PAGES_META}</head>`)
  const pagesSwJs = readFileSync(path.join(distDir, 'sw.js'), 'utf8') + PAGES_SW_MARKER

  let mode: HostMode = 'pages'

  const handlePages = (req: IncomingMessage, res: ServerResponse) => {
    const url = new URL(req.url ?? '/', ORIGIN)
    const pathname = url.pathname

    // Cloudflare Pages redirects /index.html to / with 308 (#284).
    if (pathname === '/index.html') {
      res.writeHead(308, { ...siteHeaders, Location: '/' })
      res.end()
      return
    }

    if (pathname === '/sw.js') {
      res.writeHead(200, {
        ...siteHeaders,
        'Content-Type': 'application/javascript; charset=utf-8',
        'Cache-Control': 'no-cache',
      })
      if (req.method !== 'HEAD') res.end(pagesSwJs)
      else res.end()
      return
    }

    const candidate = path.resolve(distDir, `.${pathname}`)
    if (
      pathname !== '/' &&
      candidate.startsWith(distDir + path.sep) &&
      existsSync(candidate) &&
      !candidate.endsWith(path.sep)
    ) {
      const ext = path.extname(candidate)
      const contentType = MIME_TYPES[ext] ?? 'application/octet-stream'
      res.writeHead(200, { ...siteHeaders, 'Content-Type': contentType })
      if (req.method !== 'HEAD') res.end(readFileSync(candidate))
      else res.end()
      return
    }

    // Pages SPA fallback: serve index.html with 200 for routes and missing files.
    res.writeHead(200, { ...siteHeaders, 'Content-Type': 'text/html; charset=utf-8' })
    if (req.method !== 'HEAD') res.end(pagesIndexHtml)
    else res.end()
  }

  const handleWorker = async (req: IncomingMessage, res: ServerResponse) => {
    const url = new URL(req.url ?? '/', ORIGIN)
    const reqHeaders: Record<string, string> = {}
    for (const [key, value] of Object.entries(req.headers)) {
      if (typeof value === 'string') reqHeaders[key] = value
    }
    const response = await miniflare.dispatchFetch(url.href, {
      method: req.method ?? 'GET',
      headers: reqHeaders,
    })
    const outHeaders: Record<string, string> = {}
    response.headers.forEach((value, key) => {
      // Node's http.Server calculates transfer-encoding / content-length from the buffer we write.
      if (key.toLowerCase() === 'transfer-encoding') return
      outHeaders[key] = value
    })
    const body = Buffer.from(await response.arrayBuffer())
    outHeaders['content-length'] = String(body.length)
    res.writeHead(response.status, outHeaders)
    if (req.method !== 'HEAD') res.end(body)
    else res.end()
  }

  const server = http.createServer((req, res) => {
    if (mode === 'pages') {
      handlePages(req, res)
    } else {
      void handleWorker(req, res).catch((err: unknown) => {
        res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' })
        res.end(String(err))
      })
    }
  })

  await new Promise<void>((resolve, reject) => {
    server.once('error', reject)
    server.listen(PORT, '127.0.0.1', () => resolve())
  })

  return {
    setMode: (next) => {
      mode = next
    },
    close: async () => {
      await new Promise<void>((resolve, reject) =>
        server.close((err) => (err ? reject(err) : resolve())),
      )
      await miniflare.dispose()
    },
  }
}

async function waitUntilInstalled(page: Page) {
  await page.waitForFunction(() => !!navigator.serviceWorker?.controller, null, {
    timeout: 30_000,
  })
  await page.waitForFunction(async () => !!(await caches.match('/index.html')), null, {
    timeout: 30_000,
  })
}

let switchboard: Switchboard

test.beforeAll(async () => {
  switchboard = await startSwitchboard()
})

test.afterAll(async () => {
  await switchboard?.close()
})

test.beforeEach(() => {
  switchboard.setMode('pages')
})

test('installed app upgrades from Pages to Worker on one origin, keeps local data and sign-in, and opens offline before and after', async ({
  page,
  context,
}) => {
  // 1. Install from the old host (Cloudflare Pages mode).
  await page.goto('/')
  await expect(page.getByRole('heading', { name: LANDING })).toBeVisible()
  await waitUntilInstalled(page)

  // Confirm we really installed the Pages build.
  expect(await page.locator('meta[name="x-cutover-host"]').getAttribute('content')).toBe('pages')
  const pagesCachedShell = await page.evaluate(
    async () => (await (await caches.match('/index.html'))?.text()) ?? '',
  )
  expect(pagesCachedShell).toContain(PAGES_META)

  // Seed origin-scoped sign-in and offline snapshot keys that must survive the host switch.
  const seededStorage: Record<string, string> = {
    'sb-rehearsal-auth-token': JSON.stringify({
      access_token: 'synthetic-rehearsal-token',
      refresh_token: 'synthetic-rehearsal-refresh',
      token_type: 'bearer',
      expires_in: 3600,
    }),
    'ma-last-user': 'rehearsal-user-id',
    'ma-selected-board': 'board-rehearsal-1',
    'ma-snapshot-board.board-rehearsal-1': JSON.stringify({
      version: 2,
      userId: 'rehearsal-user-id',
      boardId: 'board-rehearsal-1',
      savedAt: '2026-12-29T00:00:00.000Z',
      tasks: [{ id: 'task-1', title: 'Survives cutover' }],
    }),
    'ma-snapshot-directory': JSON.stringify({
      version: 2,
      userId: 'rehearsal-user-id',
      boards: [{ id: 'board-rehearsal-1', name: 'Personal' }],
    }),
    'ma-snapshot-settings': JSON.stringify({
      version: 2,
      userId: 'rehearsal-user-id',
      theme: 'chalk',
    }),
  }
  await page.evaluate((entries) => {
    for (const [key, value] of Object.entries(entries)) localStorage.setItem(key, value)
  }, seededStorage)

  // 2. Confirm the installed app opens offline BEFORE the switch (Pages 308 /index.html -> /).
  await context.setOffline(true)
  const offlineBefore = await page.reload()
  expect(offlineBefore?.fromServiceWorker()).toBe(true)
  await expect(page.getByRole('heading', { name: LANDING })).toBeVisible()
  expect(await page.locator('meta[name="x-cutover-host"]').getAttribute('content')).toBe('pages')

  // 3. Return online and switch the SAME origin to the Cloudflare Worker.
  await context.setOffline(false)
  switchboard.setMode('worker')

  // Reloading navigates network-first to the Worker and lets the browser discover the new /sw.js.
  await page.reload()
  await expect(page.getByRole('heading', { name: LANDING })).toBeVisible()
  await expect(page.locator('meta[name="x-cutover-host"]')).toHaveCount(0)

  // The app must offer the new version and take over when the user accepts it.
  // This fails if the new Worker service worker never installs or never takes control.
  await expect(page.getByText('A new version of Magic Agenda is available.')).toBeVisible()
  await page.getByRole('button', { name: 'Refresh' }).click()
  await page.waitForLoadState('load')
  await expect(page.getByRole('heading', { name: LANDING })).toBeVisible()

  // Confirm the Worker's service worker replaced the Pages precached shell.
  await expect
    .poll(async () =>
      page.evaluate(async () => (await (await caches.match('/index.html'))?.text()) ?? ''),
    )
    .not.toContain(PAGES_META)
  const swText = await page.evaluate(async () =>
    (await fetch('/sw.js', { cache: 'no-store' })).text(),
  )
  expect(swText).not.toContain('cutover-rehearsal-host: pages')

  // 4. Confirm origin-scoped sign-in and local snapshots survived the upgrade intact.
  const storageAfter = await page.evaluate((keys) => {
    const out: Record<string, string | null> = {}
    for (const key of keys) out[key] = localStorage.getItem(key)
    return out
  }, Object.keys(seededStorage))
  expect(storageAfter).toEqual(seededStorage)

  // 5. Confirm the upgraded app opens offline AFTER the switch, serving the Worker shell.
  await context.setOffline(true)
  const offlineAfter = await page.reload()
  expect(offlineAfter?.fromServiceWorker()).toBe(true)
  await expect(page.getByRole('heading', { name: LANDING })).toBeVisible()
  await expect(page.locator('meta[name="x-cutover-host"]')).toHaveCount(0)
})

test('a tab left open across the Pages-to-Worker switch keeps working and survives a missing lazy chunk (#861)', async ({
  page,
  context,
}) => {
  // Open the tab while Pages serves the origin.
  await page.goto('/')
  await expect(page.getByRole('heading', { name: LANDING })).toBeVisible()
  await waitUntilInstalled(page)
  expect(await page.locator('meta[name="x-cutover-host"]').getAttribute('content')).toBe('pages')

  // Switch the origin to the Worker while this tab stays open.
  switchboard.setMode('worker')

  // Navigating to other routes from the open tab continues working under the Worker.
  await page.getByRole('link', { name: 'Privacy' }).click()
  await expect(page.getByRole('heading', { name: 'Privacy Policy' })).toBeVisible()

  // Simulate a lazy chunk whose old hash no longer exists on the Worker: the Worker's SPA
  // fallback answers with 200 text/html. Neither the page nor the service worker cache breaks.
  const goneAsset = /\/assets\/BoardPreview-.*\.js$/
  await context.route(goneAsset, (route) =>
    route.fulfill({
      status: 200,
      contentType: 'text/html; charset=utf-8',
      body: '<!doctype html>',
    }),
  )
  await page.goto('/')
  await expect(page.getByRole('heading', { name: LANDING })).toBeVisible()

  // The Worker's service worker must not have stored the HTML shell under /assets/.
  const poisonedAssets = await page.evaluate(async () => {
    const found: string[] = []
    for (const name of await caches.keys()) {
      const cache = await caches.open(name)
      for (const req of await cache.keys()) {
        const pathname = new URL(req.url).pathname
        const type = (await cache.match(req))?.headers.get('content-type') ?? ''
        if (pathname.startsWith('/assets/') && type.includes('text/html')) found.push(pathname)
      }
    }
    return found
  })
  expect(poisonedAssets).toEqual([])
})
