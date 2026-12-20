import { configDefaults, defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { readBuildFacts, resolveBuildInfo, type BuildInfo } from './scripts/build-info'
import { nodeTestSuites } from './scripts/node-test-suites'

// Tests get a fixed value: a suite that read the real checkout would change with every commit.
const buildInfo: BuildInfo = process.env.VITEST
  ? { version: '0.0.0', commit: '0000000' }
  : resolveBuildInfo(readBuildFacts())

// https://vite.dev/config/  +  https://vitest.dev/config/
export default defineConfig({
  define: { __BUILD_INFO__: JSON.stringify(buildInfo) },
  // This repo's port allocation (docs/agents/local-runs.md#ports). strictPort makes a collision fail
  // at startup instead of drifting to the next port, where the auth redirect allow-list breaks.
  server: { port: 5473, strictPort: true },
  preview: { port: 4473, strictPort: true },
  plugins: [
    react(),
    VitePWA({
      strategies: 'injectManifest',
      srcDir: 'src',
      filename: 'sw.ts',
      // The plugin's auto-registration injects an INLINE script, which our
      // script-src 'self' CSP blocks. main.tsx registers explicitly instead.
      injectRegister: false,
      registerType: 'prompt',
      injectManifest: {
        globPatterns: ['**/*.{js,css,html,svg,png,webmanifest}'],
        // The social image is for link-preview crawlers, which never run the worker. At about
        // 760 KB it would be most of every install's download for nothing.
        globIgnores: ['og.png'],
      },
      manifest: {
        // Must stay "Magic Agenda": it has to match the OAuth consent screen and the
        // index.html noscript block. Google's branding review is why that rule exists.
        name: 'Magic Agenda',
        short_name: 'Agenda',
        description:
          'A tactile, multi-user task board — a draggable sticky-note calendar that syncs across your devices.',
        id: '/',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        background_color: '#0b0f1f',
        theme_color: '#0b0f1f',
        icons: [
          { src: '/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          {
            src: '/icon-maskable-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      devOptions: { enabled: false },
    }),
  ],
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: './src/test/setup.ts',
    // CSS stays out of the tests, except the global stylesheet: publicPalette.test.ts reads it raw
    // to hold its pre-React and `<noscript>` colours to the public palette (#803).
    css: { include: [/src[\\/]index\.css(?:$|\?)/] },
    // Deno tests, not Vitest tests — run with `cd supabase/functions && deno test`.
    // Vitest's default `include` matches the whole repo, so without this the RLS integration
    // tests -- and the Playwright specs under tests/e2e/ -- would be swept into `npm test`,
    // which must never need Docker, a database, or a browser.
    // The canonical scripts' tests are shared verbatim across repositories and use node:test, so
    // `npm run test:scripts` runs them instead, from the one list in scripts/node-test-suites.ts.
    exclude: [...configDefaults.exclude, 'supabase/functions/**', 'tests/**', ...nodeTestSuites],
    // Hermetic: tests never touch a real project (getSession is local-only anyway).
    // Port 1 is privileged (root can bind it) but nothing listens there, so an unmocked call
    // gets ECONNREFUSED and fails loudly. Do NOT use 54321 here -- that is the local Supabase
    // stack's port and it is live during `test:rls`.
    env: {
      VITE_SUPABASE_URL: 'http://127.0.0.1:1',
      VITE_SUPABASE_ANON_KEY: 'test-anon-key',
      VITE_TURNSTILE_SITE_KEY: 'test-turnstile-site-key',
    },
  },
})
