import { render, screen } from '@testing-library/react'
import { afterEach, expect, test } from 'vitest'
import { installAppearance, uninstallAppearance } from '../test/appearance'
import { Spinner } from './Spinner'

afterEach(() => uninstallAppearance())

// The plain spinner is also what App.tsx shows in front of the Board, which ignores Appearance, so
// only a page outside a Board that waits on the network asks for the control (#803).
test('a plain spinner offers no Appearance control', () => {
  installAppearance()
  render(<Spinner />)
  expect(screen.getByText('Loading…')).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: /^Appearance: / })).not.toBeInTheDocument()
})

test('a spinner asked to offers the Appearance control', () => {
  installAppearance()
  render(<Spinner label="Opening invitation…" offerAppearance />)
  expect(screen.getByRole('button', { name: 'Appearance: System' })).toBeInTheDocument()
})
