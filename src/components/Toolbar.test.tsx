import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, test, vi } from 'vitest'
import { ThemeProvider } from '../theme/ThemeProvider'
import { Toolbar, type ToolbarProps } from './Toolbar'
import { VIEW_OPTIONS } from '../lib/displayNames'

function renderToolbar(overrides: Partial<ToolbarProps> = {}) {
  const onOpenSettings = overrides.onOpenSettings ?? vi.fn()
  return render(
    <ThemeProvider>
      <Toolbar
        views={[{ key: 'calendar', label: 'Calendar' }]}
        view="calendar"
        onChangeView={() => {}}
        showNav={false}
        navLabel=""
        onPrev={() => {}}
        onNext={() => {}}
        onToday={() => {}}
        onAddInbox={() => {}}
        onOpenSettings={onOpenSettings}
        {...overrides}
      />
    </ThemeProvider>,
  )
}

test('the settings gear invokes onOpenSettings', async () => {
  const onOpenSettings = vi.fn()
  renderToolbar({ onOpenSettings })
  await userEvent.click(screen.getByRole('button', { name: 'Settings' }))
  expect(onOpenSettings).toHaveBeenCalledTimes(1)
})

test('the Today button shows the overdue count when nonzero', () => {
  renderToolbar({ showNav: true, navLabel: 'July 2026', overdueCount: 3 })
  expect(screen.getByRole('button', { name: 'Today (3)' })).toBeInTheDocument()
})

test('the toolbar is a banner landmark carrying the page heading', () => {
  renderToolbar()
  expect(screen.getByRole('banner')).toBeInTheDocument()
  expect(screen.getByRole('heading', { level: 1, name: 'Magic Agenda' })).toBeInTheDocument()
})

// jsdom's matchMedia answers against a 1024px viewport, so the test above renders the desktop
// branch. The mobile branch is a separate JSX tree and needs the same treatment or the phone
// layout keeps failing both rules.
const stubMobile = () =>
  vi.stubGlobal(
    'matchMedia',
    vi.fn(() => ({ matches: true, addEventListener: () => {}, removeEventListener: () => {} })),
  )

test('the mobile toolbar is a banner landmark carrying the page heading', () => {
  stubMobile()
  try {
    renderToolbar()
    expect(screen.getByRole('banner')).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1, name: 'Magic Agenda' })).toBeInTheDocument()
  } finally {
    vi.unstubAllGlobals()
  }
})

// Width over height of the heading's logo: the full lockup is 5.84:1, the mark alone is square.
function logoProportion(): number {
  const heading = screen.getByRole('heading', { level: 1, name: 'Magic Agenda' })
  const logo = within(heading).getByRole('img', { name: 'Magic Agenda' })
  return Number(logo.getAttribute('width')) / Number(logo.getAttribute('height'))
}

test('desktop shows the full lockup (#799)', () => {
  renderToolbar()
  expect(logoProportion()).toBeCloseTo(5.84)
})

test('phones show the mark alone, whole rather than cropped (#799)', () => {
  stubMobile()
  try {
    renderToolbar()
    expect(logoProportion()).toBe(1)
  } finally {
    vi.unstubAllGlobals()
  }
})

describe('phone controls (#564)', () => {
  afterEach(() => vi.unstubAllGlobals())

  test('Sign out leaves the phone header', () => {
    stubMobile()
    renderToolbar({ onSignOut: () => {} })
    expect(screen.queryByRole('button', { name: 'Sign out' })).not.toBeInTheDocument()
  })

  test('the controls button reports whether the controls are open, and toggles them', async () => {
    stubMobile()
    const onToggleControls = vi.fn()
    renderToolbar({ onToggleControls, controlsOpen: false })
    const button = screen.getByRole('button', { name: 'Search and filters' })
    expect(button).toHaveAttribute('aria-expanded', 'false')
    await userEvent.click(button)
    expect(onToggleControls).toHaveBeenCalledTimes(1)
  })

  test('an active filter is part of the controls button’s name', () => {
    stubMobile()
    renderToolbar({ onToggleControls: () => {}, filterActive: true })
    expect(
      within(
        screen.getByRole('button', { name: 'Search and filters, filters active' }),
      ).getByTestId('filter-marker'),
    ).toBeInTheDocument()
  })

  test('no filter, no marker', () => {
    stubMobile()
    renderToolbar({ onToggleControls: () => {} })
    expect(screen.queryByTestId('filter-marker')).not.toBeInTheDocument()
  })

  test('New task keeps its full name where only the plus icon shows', () => {
    stubMobile()
    renderToolbar()
    const button = screen.getByRole('button', { name: '+ New task' })
    // The icon draws the plus; no glyph is left in the text.
    expect(button).toHaveTextContent(/^$/)
    expect(button).toHaveAttribute('title', 'New task')
  })

  test('desktop New task shows its name beside the plus icon and keeps its full name', () => {
    renderToolbar()
    expect(screen.getByRole('button', { name: '+ New task' })).toHaveTextContent(/^New task$/)
  })

  // #804: phones show each View's icon alone; its name stays the button's name and tooltip.
  test('phone View buttons show only their icons and are named after their Views', () => {
    stubMobile()
    renderToolbar({ views: VIEW_OPTIONS })
    for (const name of ['Calendar', 'Week', 'Agenda', 'Kanban']) {
      const button = screen.getByRole('button', { name })
      expect(button).toHaveTextContent(/^$/)
      expect(button.querySelector('svg[aria-hidden="true"]')).not.toBeNull()
      // The label names it, as Icon.tsx requires of an icon-only control; the title is the tooltip.
      expect(button).toHaveAttribute('aria-label', name)
      expect(button).toHaveAttribute('title', name)
    }
  })

  test('desktop View buttons show their names beside their icons', () => {
    renderToolbar({ views: VIEW_OPTIONS })
    for (const name of ['Calendar', 'Week', 'Agenda', 'Kanban']) {
      const button = screen.getByRole('button', { name })
      expect(button).toHaveTextContent(new RegExp(`^${name}$`))
      expect(button.querySelector('svg[aria-hidden="true"]')).not.toBeNull()
    }
  })

  test('the desktop toolbar keeps Sign out and has no controls button', () => {
    renderToolbar({ onSignOut: () => {}, onToggleControls: () => {} })
    expect(screen.getByRole('button', { name: 'Sign out' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Search and filters/ })).not.toBeInTheDocument()
  })
})

// #805: the month and week arrows were named only by their glyphs, and Settings drew a gear glyph.
describe('icon-only toolbar buttons are named, not drawn with glyphs', () => {
  afterEach(() => vi.unstubAllGlobals())

  const checkIconOnly = (name: string) => {
    const button = screen.getByRole('button', { name })
    expect(button).toHaveTextContent(/^$/)
    expect(button.querySelector('svg[aria-hidden="true"]')).not.toBeNull()
    expect(button).toHaveAttribute('aria-label', name)
    expect(button).toHaveAttribute('title', name)
  }

  test.each([
    ['desktop', () => {}],
    ['phone', stubMobile],
  ])('%s Previous, Next and Settings', (_, setUp) => {
    setUp()
    renderToolbar({ showNav: true, navLabel: 'July 2026' })
    for (const name of ['Previous', 'Next', 'Settings']) checkIconOnly(name)
  })

  test.each([
    ['desktop', () => {}],
    ['phone', stubMobile],
  ])('%s Previous and Next move the period', async (_, setUp) => {
    setUp()
    const onPrev = vi.fn()
    const onNext = vi.fn()
    renderToolbar({ showNav: true, navLabel: 'July 2026', onPrev, onNext })
    await userEvent.click(screen.getByRole('button', { name: 'Previous' }))
    await userEvent.click(screen.getByRole('button', { name: 'Next' }))
    expect(onPrev).toHaveBeenCalledTimes(1)
    expect(onNext).toHaveBeenCalledTimes(1)
  })
})
