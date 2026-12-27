/**
 * Magic Agenda's service worker. Authored here rather than generated: vite-plugin-pwa runs in
 * injectManifest mode and only supplies `self.__WB_MANIFEST`, so nothing workbox ships ends up
 * in the deployed worker.
 *
 * The load-bearing decision is that navigations are NETWORK-FIRST. A service worker is the one
 * artifact a merge to `main` cannot reach — it lives on the user's device — so an online user
 * must always receive the newest index.html. Cache-first is used only for content-hashed assets,
 * which are immutable by construction. See docs/runbooks/service-worker-rollback.md.
 */
import { fetchAsset, isPageInPlaceOfAsset } from './sw/assets'
import { isCacheFirst, isNavigation, isNeverCached } from './sw/policy'
import { notificationFromPush } from './sw/notifications'
import { servableShell } from './sw/shell'

// Typechecked under tsconfig.worker.json (WebWorker lib, no DOM). Still an `unknown` hop, not a
// direct cast: lib.webworker.d.ts types the ambient `self` generically as `WorkerGlobalScope`
// (shared by dedicated/shared/service workers alike), not narrowed to `ServiceWorkerGlobalScope`,
// so the two types don't sufficiently overlap for TS to allow a direct assertion.
const sw = self as unknown as ServiceWorkerGlobalScope

// Interface merge, not a redeclaration of `self` itself: workbox-build's injectManifest looks for
// the literal, un-aliased substring `self.__WB_MANIFEST` in the *bundled* output to know where to
// splice in the precache list — bundlers never rename a bare, unbound global reference like `self`,
// but they do rename local variables (the `sw` alias above), so reading through `sw` here would
// bundle to something injectManifest can never find. Augmenting the ambient interface lets
// `self.__WB_MANIFEST` below type-check without a second local alias.
declare global {
  interface WorkerGlobalScope {
    __WB_MANIFEST: { url: string; revision: string | null }[]
  }
}

// Bump to invalidate every cache at once.
const VERSION = 'v1'
const PRECACHE = `ma-precache-${VERSION}`
const RUNTIME = `ma-runtime-${VERSION}`
const SHELL = '/index.html'

sw.addEventListener('install', (event) => {
  // The injected manifest emits root-relative URLs with no leading slash (e.g. "index.html"), so
  // deduping on the raw strings misses that "index.html" and SHELL ("/index.html") resolve to the
  // same request. Resolve everything to an absolute URL first, then dedupe on that.
  const base = sw.location.href
  const urls = self.__WB_MANIFEST.map((e) => new URL(e.url, base).href)
  const toPrecache = [...new Set([...urls, new URL(SHELL, base).href])]
  event.waitUntil(
    (async () => {
      // Not cache.addAll, which accepts any 200: the host answers a missing file with the HTML
      // shell and a 200, and addAll would keep that page as the script (#861). Failing the install
      // instead leaves the working version in place, and the browser tries again later. Everything
      // is fetched before anything is stored, because the cache name is unchanged between workers
      // and the active one is still serving from it.
      const fetched = await Promise.all(
        toPrecache.map(async (url) => {
          const response = await fetchAsset(url)
          if (!response.ok || isPageInPlaceOfAsset(new URL(url), response)) {
            throw new Error(`No usable copy of ${url} to install`)
          }
          return { url, response }
        }),
      )
      const cache = await caches.open(PRECACHE)
      // On Cloudflare Pages `/index.html` redirects to `/`, and a navigation cannot use a
      // redirected response (#284), so store the copy it can. Storing over the same names is also
      // what repairs a device that an earlier worker left with a bad entry.
      await Promise.all(fetched.map(({ url, response }) => cache.put(url, servableShell(response))))
    })(),
  )
})

sw.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys()
      await Promise.all(
        keys.filter((k) => k !== PRECACHE && k !== RUNTIME).map((k) => caches.delete(k)),
      )
      await sw.clients.claim()
    })(),
  )
})

sw.addEventListener('message', (event) => {
  if ((event.data as { type?: string } | null)?.type === 'SKIP_WAITING') void sw.skipWaiting()
})

sw.addEventListener('push', (event) => {
  let value: unknown = null
  try {
    value = event.data?.json()
  } catch {
    // A malformed payload must still result in a visible notification. Silent push is not used.
  }
  const notification = notificationFromPush(value)
  event.waitUntil(sw.registration.showNotification(notification.title, notification.options))
})

sw.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const raw = (event.notification.data as { url?: unknown } | null)?.url
  const path = typeof raw === 'string' && raw.startsWith('/') ? raw : '/'
  const target = new URL(path, sw.location.origin).href
  event.waitUntil(
    (async () => {
      const windows = await sw.clients.matchAll({ type: 'window', includeUncontrolled: true })
      const existing = windows[0]
      if (existing) {
        await existing.navigate(target)
        await existing.focus()
        return
      }
      await sw.clients.openWindow(target)
    })(),
  )
})

async function networkFirst(request: Request): Promise<Response> {
  try {
    const res = await fetch(request)
    if (res.ok) {
      const cache = await caches.open(PRECACHE)
      await cache.put(SHELL, res.clone())
    }
    return res
  } catch {
    // A navigation's own fetch cannot come back redirected (its redirect mode is `manual`), and
    // install stores a clean shell, so this copy is a safety net rather than the fix: whatever
    // else might put a redirected shell in the cache, a navigation must never be answered with it.
    const cached = (await caches.match(SHELL)) ?? (await caches.match(request))
    if (cached) return servableShell(cached)
    throw new Error('offline and no cached shell')
  }
}

async function cacheFirst(request: Request): Promise<Response> {
  const url = new URL(request.url)
  const cached = await caches.match(request)
  if (cached && !isPageInPlaceOfAsset(url, cached)) return cached
  if (cached) {
    // Stored by a worker from before #861. It is useless even offline, so drop it.
    await Promise.all(
      [PRECACHE, RUNTIME].map(async (name) => (await caches.open(name)).delete(request)),
    )
  }
  try {
    const res = await fetchAsset(request)
    if ((res.ok && !isPageInPlaceOfAsset(url, res)) || res.type === 'opaque') {
      const cache = await caches.open(RUNTIME)
      await cache.put(request, res.clone())
    }
    return res
  } catch {
    // The fetch was refused outright — CSP, offline, DNS. This branch must never rethrow.
    //
    // It exists because of a real production failure (v1.2.36): the worker's fetch of the Google
    // Fonts stylesheet was CSP-blocked by a too-narrow connect-src, this function had no catch,
    // and the rejection reached respondWith() — which turns ONE unavailable asset into a hard
    // NetworkError for the page, taking out the whole stylesheet for every controlled visitor.
    // The connect-src is fixed (see public/_headers), but the fragility was the real defect: any
    // future font-host outage would do the same. Fail soft instead.
    //
    // Retry the cache ignoring the query string first. Google Fonts URLs carry a long `family=`
    // query, so a previously cached response for a near-identical URL is a better answer than
    // nothing. Otherwise return a network error for THIS request only — the page survives, the
    // one asset does not.
    const stale = await caches.match(request, { ignoreSearch: true })
    return stale ?? Response.error()
  }
}

sw.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET') return
  const url = new URL(request.url)
  if (isNeverCached(url)) return // straight to the network, never observed
  if (isNavigation(request)) {
    event.respondWith(networkFirst(request))
    return
  }
  if (isCacheFirst(url, sw.location.origin)) event.respondWith(cacheFirst(request))
})
