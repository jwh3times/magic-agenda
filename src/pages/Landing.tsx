import { lazy, Suspense, useState, type ComponentType } from 'react'
import { Link } from 'react-router'
import type { ThemeName } from '../types/task'
import { THEME_OPTIONS } from '../lib/displayNames'
import { useDocumentTitle } from '../lib/useDocumentTitle'
import { useIsMobile } from '../lib/useMediaQuery'
import { previewHeight } from '../components/landing/previewHeight'
import { AppearanceMenu } from '../components/AppearanceMenu'
import { MagicAgendaLogo } from '../components/MagicAgendaLogo'
import { publicPageBackground, usePublicPalette } from '../theme/publicPalette'

// The preview drags in TaskCard, cardStyles, chrome and the mock board — ~30 kB that the hero,
// the copy, and the CTA do not need. Loading it separately keeps the entry chunk (which every
// visitor pays for, signed in or not) from growing, and the text above the fold paints first.
// The placeholder below reserves the preview's height (`previewHeight`, #499) so nothing shifts
// when it arrives. If it never does, because a deploy replaced the file, the placeholder stays:
// the preview is decoration, so it is not worth a message, and an unhandled failure would take the
// whole page down with it (#861).
const BoardPreview = lazy(() =>
  import('../components/landing/BoardPreview').then(
    (m): { default: ComponentType<{ theme: ThemeName }> } => ({ default: m.BoardPreview }),
    () => ({ default: BoardPreviewPlaceholder }),
  ),
)

function BoardPreviewPlaceholder() {
  const isMobile = useIsMobile()
  const palette = usePublicPalette()
  return (
    <div
      aria-hidden="true"
      style={{
        height: previewHeight(isMobile),
        borderRadius: 14,
        background: palette.placeholderBg,
        border: `1px solid ${palette.placeholderBorder}`,
      }}
    />
  )
}

/**
 * The signed-out home page. Signed-in visitors get `BoardPage` at the same URL (see `HomeRoute`
 * in App.tsx), so there is no URL migration and no bookmark churn.
 *
 * It exists because `/` used to be a login wall, which is why Google's OAuth branding verification
 * fails: the home page did not explain what the app is. Keep it truthful — every claim below is a
 * feature that actually ships.
 *
 * Styling follows the auth pages (the public-page palette, as `authChrome.ts` does), not the board
 * themes, so the marketing chrome frames the preview instead of competing with it.
 */

const FEATURES = [
  ['Drag and drop', 'Move tasks across days, the week, columns, and the inbox.'],
  ['Four views', 'Calendar, Week, Agenda, and Kanban — pick where you land.'],
  ['Recurring tasks', 'Daily, weekly, or monthly, with this-occurrence vs. all-future edits.'],
  ['Due times and pins', 'Give a task a time, and pin the ones that matter most.'],
  ['Overdue roll-forward', 'Active past-due work is surfaced and moved in one click.'],
  [
    'Private by default',
    'A board is visible only to its members, enforced by the database itself.',
  ],
]

export function Landing() {
  const [theme, setTheme] = useState<ThemeName>('cork')
  const isMobile = useIsMobile()
  const palette = usePublicPalette()
  // Read once, not on every render: `react/purity` treats a bare `new Date()` in render as impure.
  const [year] = useState(() => new Date().getFullYear())
  useDocumentTitle(
    'Magic Agenda — a drag-and-drop sticky-note task board',
    'A drag-and-drop task board that feels like a corkboard, not a spreadsheet. Three themes, recurring tasks, due times — synced across every device.',
  )

  return (
    <div
      style={{
        minHeight: '100%',
        background: publicPageBackground(palette),
        color: palette.text,
        fontFamily: 'system-ui, sans-serif',
        colorScheme: palette.scheme,
      }}
    >
      <div
        style={{ maxWidth: 980, margin: '0 auto', padding: isMobile ? '20px 16px' : '28px 24px' }}
      >
        <header
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 16,
          }}
        >
          {/* The app name is real text, not just a logo's accessible name. Google's branding
              verification compares the app name configured for the consent screen with the name
              on this home page, and a wordmark that is drawn rather than written cannot satisfy
              it. Only the name has to match: nothing requires this logo to match the
              consent-screen logo, so the logo can change without a new review. */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            {/* Decorative: the text beside it already names the product. */}
            <MagicAgendaLogo compact variant={palette.logo} height={32} decorative />
            <span style={{ fontSize: 19, fontWeight: 800, letterSpacing: '-0.3px' }}>
              Magic Agenda
            </span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <Link
              to="/login"
              style={{
                color: palette.text,
                textDecoration: 'none',
                fontSize: 14,
                fontWeight: 700,
              }}
            >
              Sign in
            </Link>
            <AppearanceMenu />
          </div>
        </header>

        <main style={{ textAlign: 'center', padding: isMobile ? '38px 0 8px' : '64px 0 12px' }}>
          <h1
            style={{
              margin: 0,
              fontSize: isMobile ? 34 : 52,
              lineHeight: 1.08,
              letterSpacing: '-1px',
              fontWeight: 800,
            }}
          >
            Your week, on sticky notes.
          </h1>
          <p
            style={{
              margin: '18px auto 0',
              maxWidth: 620,
              fontSize: isMobile ? 16 : 18,
              lineHeight: 1.55,
              color: palette.mutedText,
            }}
          >
            Magic Agenda is a drag-and-drop task board that feels like a corkboard, not a
            spreadsheet. Three themes, recurring tasks, due times — synced across every device.
          </p>
          <div
            style={{
              display: 'flex',
              justifyContent: 'center',
              gap: 12,
              marginTop: 28,
              flexWrap: 'wrap',
            }}
          >
            <Link
              to="/login"
              style={{
                padding: '13px 26px',
                borderRadius: 10,
                background: palette.accent,
                color: palette.accentFg,
                textDecoration: 'none',
                fontSize: 15,
                fontWeight: 800,
              }}
            >
              Get started
            </Link>
          </div>
        </main>

        <section aria-label="Live board preview" style={{ marginTop: isMobile ? 32 : 44 }}>
          <h2
            style={{
              margin: 0,
              textAlign: 'center',
              fontSize: isMobile ? 24 : 30,
              lineHeight: 1.15,
              letterSpacing: '-0.5px',
              fontWeight: 800,
            }}
          >
            Pick your style. Make it yours.
          </h2>
          <p
            style={{
              margin: isMobile ? '10px auto 20px' : '12px auto 26px',
              maxWidth: 620,
              textAlign: 'center',
              fontSize: isMobile ? 15 : 16,
              lineHeight: 1.55,
              color: palette.mutedText,
            }}
          >
            Put book club on Friday. Move it to Sunday. Keep the checklist with the note. Choose the
            warmth of Cork, the bold colors of Neon-Brutalist or the soft light of Aurora-Glass.
          </p>
          <Suspense fallback={<BoardPreviewPlaceholder />}>
            <BoardPreview theme={theme} />
          </Suspense>
          <div
            style={{
              display: 'flex',
              justifyContent: 'center',
              gap: 8,
              marginTop: 14,
              flexWrap: 'wrap',
            }}
          >
            {THEME_OPTIONS.map((t) => {
              const active = t.key === theme
              return (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setTheme(t.key)}
                  aria-pressed={active}
                  style={{
                    padding: '8px 14px',
                    borderRadius: 999,
                    border: `1px solid ${active ? palette.accent : palette.controlBorder}`,
                    background: active ? palette.accentSoft : 'transparent',
                    color: palette.text,
                    fontSize: 13,
                    fontWeight: 700,
                    cursor: 'pointer',
                    fontFamily: 'inherit',
                  }}
                >
                  {t.label}
                </button>
              )
            })}
          </div>
          <p
            style={{ textAlign: 'center', fontSize: 12.5, color: palette.mutedText, marginTop: 10 }}
          >
            A live preview — that is the real board rendering, not a screenshot.
          </p>
        </section>

        <section
          aria-label="Features"
          style={{
            display: 'grid',
            gridTemplateColumns: isMobile ? '1fr' : 'repeat(3, minmax(0, 1fr))',
            gap: isMobile ? 18 : 26,
            margin: isMobile ? '40px 0 8px' : '64px 0 16px',
          }}
        >
          {FEATURES.map(([title, body]) => (
            <div key={title}>
              <h2 style={{ margin: '0 0 6px', fontSize: 15, fontWeight: 800 }}>{title}</h2>
              <p style={{ margin: 0, fontSize: 14, lineHeight: 1.5, color: palette.mutedText }}>
                {body}
              </p>
            </div>
          ))}
        </section>

        <footer
          style={{
            marginTop: isMobile ? 36 : 56,
            paddingTop: 18,
            borderTop: `1px solid ${palette.footerRule}`,
            display: 'flex',
            justifyContent: 'space-between',
            gap: 12,
            flexWrap: 'wrap',
            fontSize: 12.5,
            color: palette.mutedText,
          }}
        >
          <span>© {year} Magic Agenda</span>
          <span style={{ display: 'flex', gap: 14 }}>
            <Link to="/privacy" style={{ color: 'inherit' }}>
              Privacy
            </Link>
            <Link to="/terms" style={{ color: 'inherit' }}>
              Terms
            </Link>
          </span>
        </footer>
      </div>
    </div>
  )
}
