import { render } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { Icon } from './Icon'
import { ICON_NAMES } from './iconPaths'

describe('Icon', () => {
  test.each(ICON_NAMES)(
    '%s is hidden from assistive technology and drawn in the text colour',
    (name) => {
      const { container } = render(<Icon name={name} />)
      const svg = container.querySelector('svg')
      expect(svg).toHaveAttribute('aria-hidden', 'true')
      expect(svg).toHaveAttribute('focusable', 'false')
      expect(svg).toHaveAttribute('viewBox', '0 0 24 24')
      expect(svg).toHaveAttribute('stroke', 'currentColor')
      expect(svg).toHaveAttribute('fill', 'none')
      // Inline paths, never a sprite with `<use>`.
      expect(container.querySelector('use, img, image')).toBeNull()
      expect(container.querySelector('path')).not.toBeNull()
    },
  )

  test('takes a size in pixels and keeps the 24 px grid', () => {
    const { container } = render(<Icon name="close" size={14} />)
    const svg = container.querySelector('svg')
    expect(svg).toHaveAttribute('width', '14')
    expect(svg).toHaveAttribute('height', '14')
    expect(svg).toHaveAttribute('viewBox', '0 0 24 24')
  })
})

/**
 * The files whose pin, close and done controls now draw with `Icon` (#802), as source text. A
 * glyph back in one of them is a control that again depends on how the system draws an emoji.
 */
const ICON_CONTROL_SOURCES = import.meta.glob<string>(
  [
    './Toolbar.tsx',
    './TaskCard.tsx',
    './TaskEditor.tsx',
    './Toast.tsx',
    './ShortcutHelp.tsx',
    './SearchFilterBar.tsx',
  ],
  { query: '?raw', import: 'default', eager: true },
)

describe('controls draw their pin, close and done with Icon', () => {
  test('every file is read', () => {
    expect(Object.keys(ICON_CONTROL_SOURCES)).toHaveLength(6)
  })

  test.each(Object.entries(ICON_CONTROL_SOURCES))(
    '%s has no pin, close or tick glyph',
    (_, source) => {
      expect(source).not.toMatch(/📌|✕|✖|✓|✔|×/u)
    },
  )
})

/**
 * The files whose controls drew a glyph the kit had no icon for (#805): the gear, the month and
 * week arrows, the back links, the Inbox collapse, Label reorder, Assigned to me, the bulk Select
 * and the drag overlay's destination. Each now draws an icon drawn to the kit's grid.
 */
const COMPANION_ICON_SOURCES = import.meta.glob<string>(
  [
    './Toolbar.tsx',
    './Inbox.tsx',
    './LabelsSection.tsx',
    './SearchFilterBar.tsx',
    '../pages/AdminPage.tsx',
    '../pages/SettingsPage.tsx',
    '../dnd/CardOverlay.tsx',
  ],
  { query: '?raw', import: 'default', eager: true },
)

describe('controls draw their companion icons with Icon', () => {
  test('every file is read', () => {
    expect(Object.keys(COMPANION_ICON_SOURCES)).toHaveLength(7)
  })

  test.each(Object.entries(COMPANION_ICON_SOURCES))(
    '%s has no gear, arrow, chevron, person or box glyph',
    (_, source) => {
      expect(source).not.toMatch(/⚙|‹|›|←|▸|▾|↑|↓|→|👤|☑/u)
    },
  )
})
