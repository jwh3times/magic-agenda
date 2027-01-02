import { expect, test, type Browser, type ConsoleMessage, type Page } from '@playwright/test'
import { isAnalyticsConsoleError, isAnalyticsUrl } from '../../scripts/cloudflare-analytics'
import { cspSources } from '../../scripts/csp'
import { landingReady } from './fixtures/determinism'

/**
 * These probes intentionally run against the deployed Cloudflare Worker preview. Authenticated app
 * behavior belongs to the isolated local-stack run; this file owns behavior `vite preview` cannot show:
 * its response headers, external-resource CSP, and service-worker navigation behavior.
 *
 * Cloudflare Web Analytics failures are ignored everywhere in this file (#794): Cloudflare injects the
 * beacon at serve time, and its failures leave the app unaffected. `isAnalyticsConsoleError`
 * checks a message's location as well as its text, because `Failed to load resource` names the
 * failing URL only in its location.
 *
 * Every request to the preview must come from the browser: never `request.get()` or `route.fetch()`,
 * which send from Node. The zone's Bot Fight Mode challenges those from a CI runner, and it has no
 * exception for one hostname (#866). The challenge is an HTML page, which one probe passed on.
 */

function collectErrors(page: Page): string[] {
  const errors: string[] = []
  page.on('console', (msg: ConsoleMessage) => {
    if (msg.type() !== 'error') return
    const value = msg.text()
    if (isAnalyticsConsoleError(value, msg.location().url)) return
    errors.push(value)
  })
  page.on('pageerror', (error) => errors.push(String(error)))
  return errors
}

/**
 * The page the preview serves at `path`, ready to pass to `route.fulfill()`, from a browser with no
 * service worker. It keeps only the headers a page needs: replaying Cloudflare's `server-timing`
 * hangs the navigation.
 */
async function servedPage(browser: Browser, path: string) {
  const context = await browser.newContext({ serviceWorkers: 'block' })
  try {
    const response = await (await context.newPage()).goto(path)
    const body = (await response?.text()) ?? ''
    expect(body, `${path} did not answer with the app`).toContain('<div id="root">')
    const { 'content-type': type, 'content-security-policy': csp } = response!.headers()
    return {
      status: response!.status(),
      headers: { 'content-type': type, 'content-security-policy': csp },
      body,
    }
  } finally {
    await context.close()
  }
}

function isTurnstileHost(hostname: string): boolean {
  // Keep this exact: public/_headers permits this origin, not arbitrary challenge subdomains.
  return hostname === 'challenges.cloudflare.com'
}

function isTurnstileFrame(url: string): boolean {
  return url.startsWith('https://') && isTurnstileHost(new URL(url).hostname)
}

test('landing renders with no console errors', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto('/')
  // The board preview is a separate lazy chunk (#498). Asserting on the heading alone could finish
  // before that chunk loaded, so an error from fetching or rendering it could go unrecorded.
  await landingReady(page)
  expect(errors).toEqual([])
})

test('the served CSP still admits attachment thumbnails', async ({ page }) => {
  // The durable half of #407. `scripts/csp-headers.test.ts` asserts the same directive in
  // `public/_headers`; this one asserts what Cloudflare actually sent, so it also covers the file
  // being renamed, not copied into `dist/`, or overridden by a rule added elsewhere. The source
  // test cannot see any of that.
  //
  // Thumbnails are `<img>` elements whose `src` is a signed Supabase Storage URL, and an `<img>`
  // is governed by `img-src` alone. Rendering a real one is deliberately out of scope: it needs an
  // authenticated upload against the live bucket and leaves objects behind. The header carries the
  // risk, and the failure it guards is invisible — `AttachmentsSection`'s `onError` degrades a
  // refused image to the same `FILE` placeholder a PDF attachment shows.
  const response = await page.goto('/')
  const policy = response?.headers()['content-security-policy']
  expect(policy, 'Cloudflare served no Content-Security-Policy at all').toBeTruthy()
  expect(cspSources(policy!, 'img-src')).toContain('https://*.supabase.co')
})

test('a preview tells search engines to stay away, on pages and assets (#865)', async ({
  browser,
  baseURL,
}) => {
  // The rule matches by hostname, so the app served locally as the Worker never sends the header.
  // Only that address skips: a preview on any other host must fail here, not pass unchecked.
  // scripts/robots-header.test.ts covers the rule itself, and that production never matches it.
  test.skip(new URL(baseURL!).hostname === '127.0.0.1', 'the header is sent by hostname')
  const context = await browser.newContext({ serviceWorkers: 'block' })
  const page = await context.newPage()
  const script = page.waitForResponse(
    (response) => new URL(response.url()).pathname.startsWith('/assets/') && response.ok(),
  )
  const landing = await page.goto('/')
  expect(landing?.headers()['x-robots-tag']).toBe('noindex')
  expect((await script).headers()['x-robots-tag']).toBe('noindex')

  const nested = await page.goto('/login')
  expect(nested?.headers()['x-robots-tag']).toBe('noindex')
  await context.close()
})

test('Turnstile loads under the deployed CSP', async ({ page }) => {
  const errors = collectErrors(page)
  const failedChallengeRequests: string[] = []
  page.on('requestfailed', (request) => {
    if (isTurnstileHost(new URL(request.url()).hostname)) {
      failedChallengeRequests.push(`${request.url()} ${request.failure()?.errorText}`)
    }
  })

  const scriptResponse = page.waitForResponse((response) => {
    const url = new URL(response.url())
    return (
      url.hostname === 'challenges.cloudflare.com' &&
      url.pathname.startsWith('/turnstile/v0/') &&
      url.pathname.endsWith('/api.js') &&
      response.request().resourceType() === 'script' &&
      response.ok()
    )
  })
  await page.goto('/login')

  await scriptResponse
  // Turnstile places its iframe in a closed shadow root, so a DOM locator cannot see it. The frame
  // tree can, and proves frame-src allowed the browser to attach the challenge document.
  await expect.poll(() => page.frames().some((frame) => isTurnstileFrame(frame.url()))).toBe(true)
  expect(failedChallengeRequests).toEqual([])
  expect(errors).toEqual([])
})

test('auth token is scrubbed before an end-of-body script reads the URL', async ({
  page,
  browser,
}) => {
  const tokenHash = 'bogus-e2e-token'
  const path = `/auth/reset?token_hash=${tokenHash}&type=recovery`
  const served = await servedPage(browser, path)
  expect(served.body).toContain('</body>')

  await page.route('**/__beacon_probe.js', async (route) => {
    await route.fulfill({
      contentType: 'application/javascript',
      body: 'document.documentElement.dataset.beaconProbeHref = document.location.href',
    })
  })
  await page.route(
    (url) => url.pathname === '/auth/reset' && url.searchParams.get('token_hash') === tokenHash,
    (route) =>
      route.fulfill({
        ...served,
        body: served.body.replace(
          '</body>',
          '<script defer src="/__beacon_probe.js"></script></body>',
        ),
      }),
  )

  await page.goto(path)
  const root = page.locator('html')
  await expect(root).toHaveAttribute('data-beacon-probe-href', /.+/)
  const observedHref = await root.getAttribute('data-beacon-probe-href')

  expect(observedHref).not.toContain('token_hash')
  expect(new URL(observedHref!).search).toBe('')
})

test('/unsubscribe works signed out, scrubs its token, and the CSP admits its POST (#770)', async ({
  page,
}) => {
  const errors = collectErrors(page)
  const token = 'bogus-e2e-unsubscribe-token'
  const posted: string[] = []
  // The function's answer is stubbed, so this never reaches the real project. A request the CSP
  // refuses never reaches a route handler either, so `posted` filling at all is the CSP proof.
  await page.route(
    (url) => url.pathname === '/functions/v1/daily-agenda-unsubscribe',
    async (route) => {
      posted.push(`${route.request().method()} ${new URL(route.request().url()).search}`)
      await route.fulfill({
        status: 200,
        headers: { 'Access-Control-Allow-Origin': '*' },
        body: 'The Daily Agenda is off.',
      })
    },
  )

  await page.goto(`/unsubscribe?token=${token}`)
  await expect(page.getByRole('button', { name: 'Turn off' })).toBeVisible()
  expect(new URL(page.url()).search).toBe('')
  expect(posted).toEqual([])

  await page.getByRole('button', { name: 'Turn off' }).click()
  await expect(page.getByText('Your Daily Agenda is off.', { exact: false })).toBeVisible()
  expect(posted).toEqual([`POST ?token=${token}`])
  expect(errors).toEqual([])
})

test('every icon the page and the manifest name is served as an image (#799)', async ({
  browser,
}) => {
  const context = await browser.newContext({ serviceWorkers: 'block' })
  const page = await context.newPage()
  // Cloudflare answers a missing file with the SPA shell and a 200, so a status check alone would pass
  // a renamed or uncopied icon. The content type is what tells an image from index.html.
  await page.goto('/')
  const head = await page.evaluate(() => ({
    links: [...document.querySelectorAll('link[rel="icon"], link[rel="apple-touch-icon"]')].map(
      (link) => link.getAttribute('href') ?? '',
    ),
    manifest: document.querySelector('link[rel="manifest"]')?.getAttribute('href') ?? '',
    // The social image's URL is absolute and names production, which serves the previous
    // deploy's file. The preview's own copy is the one this change ships.
    social: new URL(
      document.querySelector('meta[property="og:image"]')?.getAttribute('content') ?? '',
    ).pathname,
  }))
  expect(head.manifest, 'the page links no web-app manifest').not.toBe('')
  const manifest = JSON.parse(
    await page.evaluate(async (path) => (await fetch(path)).text(), head.manifest),
  ) as { icons: { src: string; purpose?: string }[] }
  expect(manifest.icons.map((icon) => icon.purpose)).toEqual(['any', 'any', 'maskable'])

  const paths = [...head.links, ...manifest.icons.map((icon) => icon.src), head.social]
  expect(paths).toEqual(
    expect.arrayContaining(['/favicon.ico', '/favicon.svg', '/apple-touch-icon.png', '/og.png']),
  )
  for (const path of paths) {
    const answer = await page.evaluate(async (url) => {
      const response = await fetch(url)
      return { status: response.status, type: response.headers.get('content-type') }
    }, path)
    expect(answer.status, path).toBe(200)
    expect(answer.type, path).toMatch(/^image\//)
  }
  await context.close()
})

test('the service worker survives a reload without breaking CSP or fonts', async ({ page }) => {
  // The bug this guards shipped TWICE (v1.2.37). A first load never reproduces it: the worker is
  // not yet controlling the page, so fonts load normally and land in the HTTP cache. Only on the
  // NEXT navigation does the worker intercept and get refused. The reload IS the test.
  const errors = collectErrors(page)
  const failed: string[] = []
  page.on('requestfailed', (request) => {
    if (isAnalyticsUrl(request.url())) return
    failed.push(`${request.url()} ${request.failure()?.errorText}`)
  })

  await page.goto('/')
  await page.waitForFunction(() => !!navigator.serviceWorker?.controller, null, {
    timeout: 30_000,
  })

  await page.reload()
  await expect(page.getByRole('heading', { name: 'Your week, on sticky notes.' })).toBeVisible()

  // document.fonts.check() returns true even when no FontFace registered. Iteration is the signal.
  const families = await page.evaluate(async () => {
    await document.fonts.ready
    return [...new Set([...document.fonts].map((font) => font.family.replace(/['"]/g, '')))]
  })
  expect(families).toContain('Libre Franklin')

  expect(errors).toEqual([])
  expect(failed).toEqual([])
})

// ——— the worker serves the shell (#284) ———
// These were believed impossible to test: CDP offline emulation "failed the top-level navigation
// before the worker was consulted". It never did. The worker answered, with a response the browser
// had to refuse: Cloudflare redirects `/index.html` to `/`, so the precached shell was a redirected
// response, and a navigation may not be answered with one. `vite preview` has no such redirect,
// which is why a local build passed and these live here.

const LANDING = 'Your week, on sticky notes.'

/** Loads the app and waits until the worker controls the page with its precache in place. */
async function installed(page: Page) {
  await page.goto('/')
  await page.waitForFunction(() => !!navigator.serviceWorker?.controller, null, {
    timeout: 30_000,
  })
  await page.waitForFunction(async () => !!(await caches.match('/index.html')), null, {
    timeout: 30_000,
  })
}

test('the installed app opens with the network down', async ({ page, context }) => {
  await installed(page)
  await context.setOffline(true)

  const response = await page.reload()

  expect(response?.fromServiceWorker()).toBe(true)
  await expect(page.getByRole('heading', { name: LANDING })).toBeVisible()
})

test('a redirected shell in the cache still opens offline', async ({ page, context }) => {
  await installed(page)
  // The serve-time safety net. Install already stores a clean shell, so plant the redirected one
  // the fix exists for: `fetch` follows the redirect, so this response is redirected. Read it back too,
  // because a cache that dropped the flag would let this pass without testing anything.
  const redirected = await page.evaluate(async () => {
    const response = await fetch('/index.html')
    await (await caches.open('ma-precache-v1')).put('/index.html', response)
    return (await caches.match('/index.html'))?.redirected
  })
  expect(redirected).toBe(true)
  await context.setOffline(true)

  const response = await page.reload()

  expect(response?.fromServiceWorker()).toBe(true)
  await expect(page.getByRole('heading', { name: LANDING })).toBeVisible()
})

test('an online navigation gets the newest shell, not the cached one', async ({
  page,
  context,
  browser,
}) => {
  // The worker is the one deployed artifact a merge cannot reach, so navigations must be
  // network-first: cache-first would make a bad deploy permanent for everyone who installed it.
  // The worker's own fetch of the page is routed here, so the network can answer with a shell the
  // cache has never seen.
  const served = await servedPage(browser, '/')
  await installed(page)
  await context.route(
    (url) => url.pathname === '/',
    (route) =>
      route.fulfill({
        ...served,
        body: served.body.replace('<body>', '<body><p id="newer-shell"></p>'),
      }),
  )

  const response = await page.reload()

  expect(response?.fromServiceWorker()).toBe(true)
  await expect(page.locator('#newer-shell')).toHaveCount(1)
})

// ——— a build asset answered with the HTML shell (#861) ———
// The host has no 404 for a missing file: it sends the app's HTML shell with a 200. These answer
// one asset that way. `lazyPage`'s own decisions are unit-tested, and `smoke.spec.ts` covers a
// signed-in page; what needs a browser here is the worker, and the landing page's lazy preview.

const HTML_SHELL = { status: 200, contentType: 'text/html; charset=utf-8', body: '<!doctype html>' }
const PREVIEW_CHUNK = /\/assets\/BoardPreview-.*\.js$/

/** Every `/assets/` entry, in any cache, that holds an HTML page instead of the asset. */
function cachedAssetsHoldingHtml(page: Page): Promise<string[]> {
  return page.evaluate(async () => {
    const found: string[] = []
    for (const name of await caches.keys()) {
      const cache = await caches.open(name)
      for (const request of await cache.keys()) {
        const path = new URL(request.url).pathname
        const type = (await cache.match(request))?.headers.get('content-type') ?? ''
        if (path.startsWith('/assets/') && type.includes('text/html')) found.push(path)
      }
    }
    return found
  })
}

test('the landing page outlives a preview file that is gone (#861)', async ({ page, context }) => {
  await context.route(PREVIEW_CHUNK, (route) => route.fulfill(HTML_SHELL))
  const refused = page.waitForResponse(PREVIEW_CHUNK)
  await page.goto('/')
  await (await refused).finished()
  // The heading paints before the import fails, and the failure is what used to remove it. So
  // give React time to act on the failure before looking.
  await page.waitForTimeout(500)
  await expect(page.getByRole('heading', { name: LANDING })).toBeVisible({ timeout: 1000 })
})

test('the worker does not store a page as an asset at runtime (#861)', async ({
  page,
  context,
}) => {
  await installed(page)
  await context.route('**/assets/gone-861.js', (route) => route.fulfill(HTML_SHELL))
  await context.route('**/assets/here-861.js', (route) =>
    route.fulfill({ status: 200, contentType: 'application/javascript', body: '1' }),
  )
  const stored = await page.evaluate(async () => {
    for (const name of ['gone', 'here']) await (await fetch(`/assets/${name}-861.js`)).text()
    return {
      gone: !!(await caches.match('/assets/gone-861.js')),
      here: !!(await caches.match('/assets/here-861.js')),
    }
  })
  // `here` proves the worker saw both requests and still caches a real asset.
  expect(stored).toEqual({ gone: false, here: true })
})

test('the worker does not install with a page in place of an asset (#861)', async ({
  page,
  context,
}) => {
  await context.route(/\/assets\/SettingsPage-.*\.js$/, (route) => route.fulfill(HTML_SHELL))
  await page.goto('/')
  // The app registers the worker itself. This joins that registration and waits for its outcome.
  const outcome = await page.evaluate(async () => {
    const registration = await navigator.serviceWorker.register('/sw.js')
    const worker = registration.installing ?? registration.waiting ?? registration.active
    if (!worker) return 'redundant'
    return new Promise<string>((resolve) => {
      const check = () => {
        if (worker.state === 'activated' || worker.state === 'redundant') resolve(worker.state)
      }
      worker.addEventListener('statechange', check)
      check()
    })
  })
  expect(outcome).toBe('redundant')
  expect(await cachedAssetsHoldingHtml(page)).toEqual([])
})

test('a page already cached as an asset is replaced by the asset (#861)', async ({ page }) => {
  // What an earlier worker can have left on a device. It blanked the app on every load.
  await installed(page)
  const planted = await page.evaluate(async () => {
    const cache = await caches.open('ma-precache-v1')
    const request = (await cache.keys()).find((r) => /\/assets\/BoardPreview-/.test(r.url))
    if (!request) return false
    const headers = { 'content-type': 'text/html; charset=utf-8' }
    await cache.put(request, new Response('<!doctype html>', { headers }))
    return true
  })
  expect(planted).toBe(true)
  expect(await cachedAssetsHoldingHtml(page)).toHaveLength(1)

  await page.reload()

  await expect(
    page.getByRole('region', { name: 'Live board preview' }).locator('[inert]'),
  ).toBeAttached()
  expect(await cachedAssetsHoldingHtml(page)).toEqual([])
})
