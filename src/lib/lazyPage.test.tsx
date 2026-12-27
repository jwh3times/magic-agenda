import { render, screen } from '@testing-library/react'
import { Suspense } from 'react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'

// `pageOpened` is module state that lasts as long as the document, so each test needs a new module.
const reload = vi.fn()
const answer = vi.fn<typeof fetch>()

beforeEach(() => {
  vi.resetModules()
  reload.mockReset()
  answer.mockReset().mockResolvedValue(new Response(null, { status: 200 }))
  vi.stubGlobal('fetch', answer)
  vi.stubGlobal('location', { ...window.location, reload })
})
afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

const gone = () => Promise.reject(new TypeError('Failed to fetch dynamically imported module'))
const opens = () => Promise.resolve(() => <p>The page</p>)

async function show(load: () => Promise<() => React.JSX.Element>) {
  const { lazyPage } = await import('./lazyPage')
  const Page = lazyPage(load)
  return render(
    <Suspense fallback={<p>Loading</p>}>
      <Page />
    </Suspense>,
  )
}

test('a page that loads is shown', async () => {
  await show(opens)
  expect(await screen.findByText('The page')).toBeInTheDocument()
  expect(reload).not.toHaveBeenCalled()
})

test('the first page to fail reloads the app, keeping the loading state up', async () => {
  // Staying pending is what keeps the loading state up until the reload lands. Asserted on the
  // promise, because React delays revealing suspended content and a render would pass too early.
  const { loadPage } = await import('./lazyPage')
  const pending = new Promise((resolve) => setTimeout(resolve, 50, 'still loading'))
  expect(await Promise.race([loadPage(gone), pending])).toBe('still loading')
  expect(reload).toHaveBeenCalledTimes(1)
})

test('it asks the server itself first, and does not wait for ever', async () => {
  await show(gone)
  await vi.waitFor(() => expect(reload).toHaveBeenCalledTimes(1))
  // HEAD and no-store keep the service worker and the HTTP cache from answering for the server.
  expect(answer).toHaveBeenCalledExactlyOnceWith('/', {
    method: 'HEAD',
    cache: 'no-store',
    signal: expect.any(AbortSignal) as AbortSignal,
  })
})

test('if the reload did not help, it says so instead of reloading again', async () => {
  const first = await show(gone)
  await vi.waitFor(() => expect(reload).toHaveBeenCalledTimes(1))
  first.unmount()

  vi.resetModules() // what the reload does to module state; sessionStorage survives it
  await show(gone)

  expect(await screen.findByRole('alert')).toHaveTextContent('may have been updated')
  expect(reload).toHaveBeenCalledTimes(1)
  screen.getByRole('button', { name: 'Reload' }).click()
  expect(reload).toHaveBeenCalledTimes(2)
})

test('two builds that keep replacing each other get one reload each', async () => {
  for (const commit of ['aaaaaaa', 'bbbbbbb', 'aaaaaaa', 'bbbbbbb']) {
    vi.resetModules()
    vi.doMock('./buildInfo', () => ({ buildInfo: { version: null, commit } }))
    const view = await show(gone)
    await vi.waitFor(() =>
      expect(reload.mock.calls.length > 0 || screen.queryByRole('alert')).toBeTruthy(),
    )
    await new Promise((resolve) => setTimeout(resolve, 0))
    view.unmount()
  }
  vi.doUnmock('./buildInfo')
  expect(reload).toHaveBeenCalledTimes(2)
})

test('a build that does not know its commit still gets only one reload', async () => {
  vi.doMock('./buildInfo', () => ({ buildInfo: { version: null, commit: null } }))
  const first = await show(gone)
  await vi.waitFor(() => expect(reload).toHaveBeenCalledTimes(1))
  first.unmount()

  vi.resetModules()
  await show(gone)
  expect(await screen.findByRole('alert')).toBeInTheDocument()
  vi.doUnmock('./buildInfo')
  expect(reload).toHaveBeenCalledTimes(1)
})

test('once a page has opened, a later failure waits for the user to reload', async () => {
  // A save made on the first page may still be in flight, and a reload would cut it off.
  await show(opens)
  await screen.findByText('The page')
  await show(gone)
  expect(await screen.findByRole('alert')).toHaveTextContent('may have been updated')
  expect(reload).not.toHaveBeenCalled()
})

test.each([
  ['the browser says so', () => vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false)],
  ['the server does not answer', () => answer.mockRejectedValue(new TypeError('Failed to fetch'))],
  ['the server is failing', () => answer.mockResolvedValue(new Response(null, { status: 503 }))],
])('offline because %s: no reload, which would lose the app', async (_why, arrange) => {
  arrange()
  await show(gone)
  expect(await screen.findByRole('alert')).toHaveTextContent('Reconnect')
  expect(reload).not.toHaveBeenCalled()
})

test('with no session storage it never reloads by itself', async () => {
  vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
    throw new DOMException('denied', 'SecurityError')
  })
  await show(gone)
  expect(await screen.findByRole('alert')).toBeInTheDocument()
  expect(reload).not.toHaveBeenCalled()
})
