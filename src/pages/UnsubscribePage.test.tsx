import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { UnsubscribePage } from './UnsubscribePage'

const TOKEN = '0b5f6c1e-2d3a-4b5c-8d9e-0f1a2b3c4d5e.mac_DEF-123'
const fetchMock = vi.fn<typeof fetch>()

function holdToken(token: string | null) {
  Object.defineProperty(window, '__magicAgendaUnsubscribeCapture', {
    configurable: true,
    value: { read: () => token },
  })
}

function renderPage() {
  return render(
    <MemoryRouter initialEntries={['/unsubscribe']}>
      <UnsubscribePage />
    </MemoryRouter>,
  )
}

beforeEach(() => {
  holdToken(TOKEN)
  fetchMock.mockReset().mockResolvedValue(new Response('The Daily Agenda is off.'))
  vi.stubGlobal('fetch', fetchMock)
})

afterEach(() => {
  vi.unstubAllGlobals()
  Reflect.deleteProperty(window, '__magicAgendaUnsubscribeCapture')
})

test('the unsubscribe page offers the Appearance control', async () => {
  renderPage()
  await screen.findByRole('main')
  expect(screen.getByRole('button', { name: /^Appearance: / })).toBeInTheDocument()
})

test('the card is headed by the logo, named "Magic Agenda"', async () => {
  renderPage()
  const heading = await screen.findByRole('heading', { level: 1, name: 'Magic Agenda' })
  expect(within(heading).getByRole('img', { name: 'Magic Agenda' })).toBeInTheDocument()
})

test('opening the link changes nothing until Turn off is pressed', async () => {
  renderPage()

  expect(await screen.findByRole('button', { name: 'Turn off' })).toBeEnabled()
  expect(fetchMock).not.toHaveBeenCalled()
})

test('Turn off posts the token and confirms, with a way back to Settings', async () => {
  renderPage()
  await userEvent.click(await screen.findByRole('button', { name: 'Turn off' }))

  expect(fetchMock).toHaveBeenCalledTimes(1)
  const [url, init] = fetchMock.mock.calls[0]
  expect(url).toBe(
    `http://127.0.0.1:1/functions/v1/daily-agenda-unsubscribe?token=${encodeURIComponent(TOKEN)}`,
  )
  expect(init?.method).toBe('POST')
  // No credentials ride along: the token is the whole authorization.
  expect(init?.credentials).toBe('omit')
  expect(await screen.findByText(/your daily agenda is off/i)).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'Turn off' })).not.toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Settings' })).toHaveAttribute('href', '/settings')
})

test('a link the server refuses says so, without a retry', async () => {
  fetchMock.mockResolvedValue(new Response('This link is not valid.', { status: 400 }))
  renderPage()
  await userEvent.click(await screen.findByRole('button', { name: 'Turn off' }))

  expect(await screen.findByRole('alert')).toHaveTextContent(/this link is not valid/i)
  expect(screen.queryByRole('button', { name: 'Turn off' })).not.toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Settings' })).toHaveAttribute('href', '/settings')
})

test.each([
  ['a server error', () => Promise.resolve(new Response('', { status: 500 }))],
  ['no connection', () => Promise.reject(new TypeError('Failed to fetch'))],
])('%s can be tried again', async (_, answer) => {
  fetchMock.mockImplementationOnce(answer)
  renderPage()
  await userEvent.click(await screen.findByRole('button', { name: 'Turn off' }))

  expect(await screen.findByRole('alert')).toHaveTextContent(/could not turn it off/i)
  await userEvent.click(screen.getByRole('button', { name: 'Turn off' }))
  expect(await screen.findByText(/your daily agenda is off/i)).toBeInTheDocument()
  expect(fetchMock).toHaveBeenCalledTimes(2)
})

test('without a token there is nothing to press', async () => {
  holdToken(null)
  renderPage()

  expect(await screen.findByText(/open the link in your email again/i)).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'Turn off' })).not.toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Settings' })).toHaveAttribute('href', '/settings')
})
