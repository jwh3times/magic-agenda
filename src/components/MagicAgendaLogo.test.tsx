import { render, screen } from '@testing-library/react'
import { expect, test } from 'vitest'
import { MagicAgendaLogo } from './MagicAgendaLogo'

test('the logo is an image named "Magic Agenda", with or without the wordmark', () => {
  render(
    <>
      <MagicAgendaLogo />
      <MagicAgendaLogo compact variant="color" />
    </>,
  )
  expect(screen.getAllByRole('img', { name: 'Magic Agenda' })).toHaveLength(2)
})

test('a decorative logo is hidden from assistive technology', () => {
  const { container } = render(<MagicAgendaLogo decorative compact variant="ink" />)
  expect(screen.queryByRole('img')).not.toBeInTheDocument()
  expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true')
})
