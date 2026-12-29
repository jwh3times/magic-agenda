import { defineConfig, devices } from '@playwright/test'

/**
 * Local Pages-to-Worker cutover rehearsal (#867). Runs against a single local origin
 * (http://127.0.0.1:41301) that starts in Cloudflare Pages mode (308 /index.html -> /, _headers,
 * SPA 200 fallback) and switches in-place to the real local Miniflare Worker built by
 * `npm run worker:check`.
 */
export default defineConfig({
  testDir: 'tests/e2e',
  testMatch: /worker-upgrade\.spec\.ts/,
  workers: 1,
  fullyParallel: false,
  retries: 0,
  forbidOnly: !!process.env.CI,
  timeout: 60_000,
  expect: { timeout: 15_000 },
  reporter: [['list']],
  use: {
    baseURL: 'http://127.0.0.1:41301',
    storageState: { cookies: [], origins: [] },
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    ...devices['Desktop Chrome'],
    channel: 'chromium',
  },
})
