// Fetching build assets for the worker's caches. Apart from sw.ts, like policy.ts, so it can be
// unit-tested: a service worker cannot run in jsdom.

/**
 * An HTML page that arrived where a script, style, image or font was asked for.
 *
 * The host has no 404 for a missing file: it answers with the app's HTML shell and a `200`, so
 * `response.ok` alone cannot tell an asset from a page (#861). Cache-first would then keep
 * serving that page as the script, and every load of the app would break until the cache version
 * changed. A URL with no file extension, or an `.html` one, may be HTML. An opaque response (a
 * cross-origin stylesheet) exposes no type, so it is never judged to be a page.
 */
export function isPageInPlaceOfAsset(url: URL, response: Response): boolean {
  const extension = /\.([a-z0-9]+)$/i.exec(url.pathname)?.[1]?.toLowerCase()
  if (!extension || extension === 'html') return false
  return /^text\/html\b/i.test(response.headers.get('content-type') ?? '')
}

/**
 * Fetch an asset, asking the server again when the answer is a page. The second request skips the
 * browser's HTTP cache, which may be what answered: the shell is sent with a lifetime of hours.
 * The result can still be a page, so check it before storing it.
 */
export async function fetchAsset(
  request: Request | string,
  fetcher: typeof fetch = fetch,
): Promise<Response> {
  const response = await fetcher(request)
  const url = new URL(typeof request === 'string' ? request : request.url)
  if (!isPageInPlaceOfAsset(url, response)) return response
  return fetcher(request, { cache: 'reload' })
}
