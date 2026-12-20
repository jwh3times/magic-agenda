import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { expect, test } from 'vitest'
import { AuthProvider } from '../auth/AuthProvider'
import { fakeAuthGateway } from '../auth/fakeAuthGateway'
import { AuthCallback } from './AuthCallback'

// While auth settles, the OAuth landing is a spinner on a page outside a Board, so it carries the
// Appearance control like the rest of them (#803).
test('the sign-in spinner offers the Appearance control', () => {
  const fake = fakeAuthGateway()
  render(
    <MemoryRouter initialEntries={['/auth/callback']}>
      <AuthProvider gateway={fake.gateway}>
        <Routes>
          <Route path="/auth/callback" element={<AuthCallback />} />
        </Routes>
      </AuthProvider>
    </MemoryRouter>,
  )
  expect(screen.getByText('Signing you in…')).toBeInTheDocument()
  expect(screen.getByRole('button', { name: /^Appearance: / })).toBeInTheDocument()
})
