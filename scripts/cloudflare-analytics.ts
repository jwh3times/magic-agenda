/**
 * Recognizing Cloudflare Web Analytics failures, which the deployed-preview probes ignore (#794).
 *
 * Cloudflare Pages injects the Web Analytics beacon at serve time: a script from
 * `static.cloudflareinsights.com` that reports to `cloudflareinsights.com`. When the beacon fails,
 * the app is unaffected (`public/_headers`, "CLOUDFLARE WEB ANALYTICS"), so its errors are not the
 * probes' concern. Chrome reports one failure several ways, and the URL is not always in the
 * message text: `Failed to load resource: net::ERR_FAILED` carries it only in the message's
 * location, and the failed request behind it is reported to `requestfailed` listeners too. Matching
 * console text alone let both through and failed four of the nine probes on every preview that
 * carried the beacon.
 *
 * The decision is by hostname, never by substring. An ignore rule that matched any mention of the
 * host would also hide a real refusal of a URL that merely carries it in a query string.
 */

const ANALYTICS_HOST = 'cloudflareinsights.com'

/** True for a URL whose host is `cloudflareinsights.com` or one of its subdomains. */
export function isAnalyticsUrl(url: string): boolean {
  let hostname: string
  try {
    // A trailing dot is the same host in fully qualified form, and it is also what a URL at the end
    // of a sentence reads as once a message's text is scanned for URLs.
    hostname = new URL(url).hostname.replace(/\.$/, '')
  } catch {
    // Chrome reports some console errors with an empty location, and that is not analytics.
    return false
  }
  return hostname === ANALYTICS_HOST || hostname.endsWith(`.${ANALYTICS_HOST}`)
}

/**
 * True for a console error that belongs to the analytics beacon: one whose location is an
 * analytics URL, or whose text names one (the CORS refusal names the endpoint in its text and
 * reports the page as its location).
 */
export function isAnalyticsConsoleError(text: string, locationUrl: string): boolean {
  if (isAnalyticsUrl(locationUrl)) return true
  // A URL in a Chrome message is quoted ('…'), so it ends at the first quote or whitespace.
  const urls = text.match(/https?:\/\/[^\s'"]+/g) ?? []
  return urls.some(isAnalyticsUrl)
}
