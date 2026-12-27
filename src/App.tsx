import { Suspense } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router'
import { AuthProvider, useAuth } from './auth/AuthProvider'
import { ProtectedRoute } from './auth/ProtectedRoute'
import { MfaChallenge } from './auth/MfaChallenge'
import { SettingsProvider } from './data/SettingsProvider'
import { BoardDirectoryProvider } from './board/BoardDirectoryProvider'
import { LabelDirectoryProvider } from './labels/LabelDirectoryProvider'
import { TodayProvider } from './data/TodayProvider'
import { Spinner } from './components/Spinner'
import { UpdatePrompt } from './components/UpdatePrompt'
import { SettingsSaveRefused } from './components/SettingsSaveRefused'
import { Login } from './pages/Login'
import { AuthCallback } from './pages/AuthCallback'
import { AuthConfirm } from './pages/AuthConfirm'
import { ResetPassword } from './pages/ResetPassword'
import { Privacy } from './pages/Privacy'
import { Terms } from './pages/Terms'
import { Landing } from './pages/Landing'
import { InvitePage } from './pages/InvitePage'
import { UnsubscribePage } from './pages/UnsubscribePage'
import { readPendingInvitation } from './invite/pendingInvitation'
import { useOfflineBoardFallback } from './auth/offlineFallback'
import { lazyPage } from './lib/lazyPage'

// The board pulls in dnd-kit, every view, the editor, and the Supabase data layer —
// lazy-load it so the login/auth path stays a small initial bundle. Every lazy page goes through
// `lazyPage`, which answers for a file the last deploy removed; a bare `lazy()` blanks the app.
const BoardPage = lazyPage(() => import('./pages/BoardPage').then((m) => m.BoardPage))
const SettingsPage = lazyPage(() => import('./pages/SettingsPage').then((m) => m.SettingsPage))
const AdminPage = lazyPage(() => import('./pages/AdminPage').then((m) => m.AdminPage))

/**
 * `/` serves two audiences: signed-out visitors get the marketing page, signed-in users get their
 * board at the same URL (no URL migration, no broken bookmarks).
 *
 * This deliberately does NOT use `ProtectedRoute`, but it must mirror THREE of that component's
 * guards, in the same relative order, or this becomes a second copy that silently drifts:
 *
 * 1. Password recovery: a session created by a recovery link has to set a new password before
 *    reaching the board. A plain `session ? <BoardPage/> : <Landing/>` silently drops that and is
 *    a session-fixation regression (see v1.2.19).
 * 2. Offline fallback: no session, offline, and a board snapshot for the last signed-in user ->
 *    render the board read-only instead of the marketing page. Both routes call the one
 *    `useOfflineBoardFallback()`, which is gated on `!passwordRecovery` too, so a lingering
 *    recovery flag from an interrupted flow can't ride this branch past the guard above. It is
 *    checked before `loading` (#740), and needing no session keeps it from ever deciding
 *    ahead of the guards on either side.
 * 3. Two-factor step-up: a session holding a verified TOTP factor owes a code before the board
 *    renders. This is the guard the drift warning above was written for — #272 added it to
 *    `ProtectedRoute` first, which covers `/settings` and **not the board**, because the board
 *    lives here. A gate on the settings page and not on the tasks would have been worse than no
 *    gate at all: it would read as protection while protecting nothing.
 *
 * `HomeRoute.test.tsx` pins all three.
 *
 * `loading` usually resolves from localStorage with no network round trip. The exception is a
 * stored token that has expired or is about to: GoTrue refreshes it first, and offline it retries
 * that refresh for about 25 s (#740), which is why the offline fallback doesn't wait for it.
 */
function HomeRoute() {
  const { session, loading, passwordRecovery, stepUpRequired } = useAuth()
  const offlineBoard = useOfflineBoardFallback()
  if (offlineBoard) {
    return (
      <Suspense fallback={<Spinner label="Loading…" />}>
        <BoardPage />
      </Suspense>
    )
  }
  if (loading) return <Spinner />
  if (!session) return <Landing />
  if (passwordRecovery) return <Navigate to="/auth/reset" replace />
  if (stepUpRequired === null) return <Spinner />
  if (stepUpRequired) return <MfaChallenge />
  // Every sign-in path — password, email confirmation, Google — lands here, so this is where a
  // Board Invitation held from before sign-in resumes (#437). After the guards above, never
  // instead of them.
  if (readPendingInvitation()) return <Navigate to="/invite" replace />
  return (
    <Suspense fallback={<Spinner label="Loading…" />}>
      <BoardPage />
    </Suspense>
  )
}

export default function App() {
  return (
    <AuthProvider>
      {/* Above <Routes>: `/` and `/settings` are mutually exclusive, so a per-page hook refetched
          settings and rebuilt the realtime channel on every navigation between them. */}
      <SettingsProvider>
        {/* Also above <Routes>, and not only for symmetry: DataSection on /settings writes tasks on
            import, so it needs a Board id too. Without one it would depend on the database's
            temporary board_id inference trigger, which is dropped once a second Board can exist. */}
        <BoardDirectoryProvider>
          <LabelDirectoryProvider>
            <TodayProvider>
              <BrowserRouter>
                <Routes>
                  <Route path="/login" element={<Login />} />
                  <Route path="/auth/callback" element={<AuthCallback />} />
                  <Route path="/auth/confirm" element={<AuthConfirm />} />
                  <Route path="/auth/reset" element={<ResetPassword />} />
                  <Route path="/invite" element={<InvitePage />} />
                  <Route path="/unsubscribe" element={<UnsubscribePage />} />
                  <Route path="/privacy" element={<Privacy />} />
                  <Route path="/terms" element={<Terms />} />
                  <Route
                    path="/settings"
                    element={
                      <ProtectedRoute>
                        <Suspense fallback={<Spinner label="Loading…" />}>
                          <SettingsPage />
                        </Suspense>
                      </ProtectedRoute>
                    }
                  />
                  {/* The role gate inside AdminPage is cosmetic; the admin RPCs are the boundary. */}
                  <Route
                    path="/admin"
                    element={
                      <ProtectedRoute>
                        <Suspense fallback={<Spinner label="Loading…" />}>
                          <AdminPage />
                        </Suspense>
                      </ProtectedRoute>
                    }
                  />
                  <Route path="/" element={<HomeRoute />} />
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </BrowserRouter>
            </TodayProvider>
          </LabelDirectoryProvider>
        </BoardDirectoryProvider>
        <UpdatePrompt />
        <SettingsSaveRefused />
      </SettingsProvider>
    </AuthProvider>
  )
}
