// @vitest-environment node
import { expect, test, vi } from 'vitest'
import { fetchAsset, isPageInPlaceOfAsset } from './assets'

const APP = 'https://magicagenda.app'
const page = () =>
  new Response('<!doctype html>', { headers: { 'content-type': 'text/html; charset=utf-8' } })
const script = () => new Response('1', { headers: { 'content-type': 'application/javascript' } })

test.each(['/assets/index-B7xK2p.js', '/assets/index-9fA1.css', '/icon-192.png', '/ICON.PNG'])(
  'HTML answering %s is a page in place of the asset (#861)',
  (path) => {
    expect(isPageInPlaceOfAsset(new URL(path, APP), page())).toBe(true)
  },
)

test.each(['/', '/index.html', '/INDEX.HTML', '/settings', '/v1.2/settings'])(
  'HTML answering %s is what was asked for',
  (path) => {
    expect(isPageInPlaceOfAsset(new URL(path, APP), page())).toBe(false)
  },
)

test.each([
  ['Text/HTML', true],
  ['application/x-text/html', false],
])('a content type of %s: %s', (type, expected) => {
  const response = new Response('x', { headers: { 'content-type': type } })
  expect(isPageInPlaceOfAsset(new URL('/assets/a.js', APP), response)).toBe(expected)
})

test('a real asset, and one whose type is hidden, are not pages', () => {
  const url = new URL('/assets/index-B7xK2p.js', APP)
  expect(isPageInPlaceOfAsset(url, script())).toBe(false)
  // An opaque font stylesheet carries no readable headers. A null body, because a string one is
  // given a `text/plain` type, and then nothing here would be missing.
  const hidden = new Response(null)
  expect(hidden.headers.get('content-type')).toBeNull()
  expect(isPageInPlaceOfAsset(url, hidden)).toBe(false)
})

test('a good answer is fetched once', async () => {
  const fetcher = vi.fn<typeof fetch>().mockResolvedValue(script())
  await fetchAsset(`${APP}/assets/a.js`, fetcher)
  expect(fetcher).toHaveBeenCalledTimes(1)
})

test('a page is asked for again past the HTTP cache, which can hold it for hours', async () => {
  const good = script()
  const fetcher = vi.fn<typeof fetch>().mockResolvedValueOnce(page()).mockResolvedValueOnce(good)
  expect(await fetchAsset(`${APP}/assets/a.js`, fetcher)).toBe(good)
  expect(fetcher).toHaveBeenLastCalledWith(`${APP}/assets/a.js`, { cache: 'reload' })
})

test('a Request, which is what the fetch handler has, is treated the same', async () => {
  const good = script()
  const fetcher = vi.fn<typeof fetch>().mockResolvedValueOnce(page()).mockResolvedValueOnce(good)
  const request = new Request(`${APP}/assets/a.js`)
  expect(await fetchAsset(request, fetcher)).toBe(good)
  expect(fetcher).toHaveBeenLastCalledWith(request, { cache: 'reload' })
})
