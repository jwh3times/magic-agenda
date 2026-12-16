// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { isAnalyticsConsoleError, isAnalyticsUrl } from './cloudflare-analytics'

/**
 * Which failures the deployed-preview probes may ignore as Cloudflare Web Analytics noise (#794).
 *
 * The rule decides by hostname. A probe that ignores too much stops seeing real CSP and network
 * breakage, so the cases that must NOT be ignored matter as much as the ones that must.
 */

describe('isAnalyticsUrl', () => {
  it('matches the beacon script and the endpoint it reports to', () => {
    expect(isAnalyticsUrl('https://static.cloudflareinsights.com/beacon.min.js')).toBe(true)
    expect(isAnalyticsUrl('https://cloudflareinsights.com/cdn-cgi/rum')).toBe(true)
  })

  it('matches the host written with a trailing dot, as a sentence-final URL reads', () => {
    expect(isAnalyticsUrl('https://cloudflareinsights.com.')).toBe(true)
    expect(isAnalyticsUrl('https://static.cloudflareinsights.com./beacon.min.js')).toBe(true)
  })

  it('does not match a host that only ends with the same letters', () => {
    expect(isAnalyticsUrl('https://evilcloudflareinsights.com/cdn-cgi/rum')).toBe(false)
  })

  it('does not match a URL that only mentions the host in its path or query', () => {
    expect(isAnalyticsUrl('https://example.com/?next=cloudflareinsights.com')).toBe(false)
    expect(isAnalyticsUrl('https://example.com/cloudflareinsights.com/beacon.min.js')).toBe(false)
  })

  it('does not match the app itself, Turnstile, or an empty or unparseable location', () => {
    expect(isAnalyticsUrl('https://a784a867.magic-agenda.pages.dev/')).toBe(false)
    expect(isAnalyticsUrl('https://challenges.cloudflare.com/turnstile/v0/api.js')).toBe(false)
    expect(isAnalyticsUrl('')).toBe(false)
    expect(isAnalyticsUrl('not a url')).toBe(false)
  })
})

describe('isAnalyticsConsoleError', () => {
  // The first two messages are the ones Chrome logged on 2026-12-16 for the beacon's refused POST
  // on a preview origin, with the location Playwright reported for each. The rest pin how URLs are
  // read out of a message's text.
  it('ignores the CORS refusal, which names the endpoint in its text', () => {
    const text =
      "Access to XMLHttpRequest at 'https://cloudflareinsights.com/cdn-cgi/rum' from origin " +
      "'https://a784a867.magic-agenda.pages.dev' has been blocked by CORS policy: No " +
      "'Access-Control-Allow-Origin' header is present on the requested resource."
    expect(isAnalyticsConsoleError(text, 'https://a784a867.magic-agenda.pages.dev/')).toBe(true)
  })

  it('ignores the failed-resource error, which carries the endpoint only in its location', () => {
    expect(
      isAnalyticsConsoleError(
        'Failed to load resource: net::ERR_FAILED',
        'https://cloudflareinsights.com/cdn-cgi/rum',
      ),
    ).toBe(true)
  })

  it('keeps the same error from any other resource', () => {
    expect(
      isAnalyticsConsoleError(
        'Failed to load resource: net::ERR_FAILED',
        'https://fonts.gstatic.com/s/librefranklin/v1/font.woff2',
      ),
    ).toBe(false)
  })

  it('finds an analytics URL that is not the first URL in the text', () => {
    const text =
      "Page 'https://a784a867.magic-agenda.pages.dev/' was refused a connection to " +
      "'https://cloudflareinsights.com/cdn-cgi/rum'."
    expect(isAnalyticsConsoleError(text, 'https://a784a867.magic-agenda.pages.dev/')).toBe(true)
  })

  it('reads a quoted bare origin up to its closing quote', () => {
    const text = "Refused to connect to 'https://cloudflareinsights.com' because of the policy."
    expect(isAnalyticsConsoleError(text, 'https://a784a867.magic-agenda.pages.dev/')).toBe(true)
  })

  it('reads a plain http URL in the text as well as an https one', () => {
    const text = "Refused to connect to 'http://cloudflareinsights.com/cdn-cgi/rum'."
    expect(isAnalyticsConsoleError(text, 'https://a784a867.magic-agenda.pages.dev/')).toBe(true)
  })

  it('keeps an app error whose text only mentions the host outside a URL host', () => {
    const text =
      "Refused to connect to 'https://example.com/?next=cloudflareinsights.com' because it " +
      'violates the following Content Security Policy directive'
    expect(isAnalyticsConsoleError(text, 'https://a784a867.magic-agenda.pages.dev/')).toBe(false)
  })
})
