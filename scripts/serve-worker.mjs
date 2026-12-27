// Serves the app locally as the Cloudflare Worker that `cloudflare.config.ts` describes, with the
// headers, routing and redirects Cloudflare would answer with. `vite preview` has none of them.
//
//   npm run build && npm run worker:serve
//
// `npm run worker:serve` runs the deploy dry run first, which validates the config and writes the
// output read here, so what is served is what `cf` would upload. Nothing reaches Cloudflare.
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

/** This repository's port for it: docs/agents/local-runs.md#ports. */
const PORT = 41300

const root = fileURLToPath(new URL('..', import.meta.url))
const output = path.join(root, '.cloudflare', 'output', 'v1', 'workers', 'default')
const config = JSON.parse(readFileSync(path.join(output, 'worker.config.json'), 'utf8'))

// `cf`'s own copy of the simulator. A second, direct dependency could drift from the one it ships.
const fromCf = createRequire(createRequire(import.meta.url).resolve('cf/package.json'))
const { Miniflare } = await import(pathToFileURL(fromCf.resolve('miniflare')).href)

const server = new Miniflare({
  host: '127.0.0.1',
  port: PORT,
  workers: [
    {
      config: {
        ...config,
        assets: { ...config.assets, directory: path.join(output, 'assets') },
        // The simulator insists on a module even for a Worker with no code. Assets answer every
        // request, so a 500 means that stopped being true.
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
console.log(`Serving the Worker at http://127.0.0.1:${PORT} (Ctrl+C to stop)`)
