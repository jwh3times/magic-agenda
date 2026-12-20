import { useEffect, useId, useRef, useState, type FocusEvent, type KeyboardEvent } from 'react'
import { APPEARANCE_NAMES, APPEARANCES, useAppearance, type Appearance } from '../theme/appearance'
import { usePublicPalette } from '../theme/publicPalette'
import { Icon } from './Icon'
import type { IconName } from './iconPaths'

const ICONS: Record<Appearance, IconName> = { system: 'monitor', light: 'sun', dark: 'moon' }

/**
 * The Appearance control in the top-right corner of a page outside a Board, above its content.
 * The landing page places `AppearanceMenu` in its own header instead, beside "Sign in".
 */
export function AppearanceCorner() {
  return (
    <div
      style={{
        position: 'fixed',
        top: 'max(12px, env(safe-area-inset-top))',
        right: 'max(12px, env(safe-area-inset-right))',
        zIndex: 10,
      }}
    >
      <AppearanceMenu />
    </div>
  )
}

/**
 * The Appearance control (#803): a menu button in the top-right corner of every page outside a
 * Board. Its icon and its name show the value in effect, "Appearance: System", and its menu offers
 * System, Light and Dark as radio items. It follows the WAI-ARIA menu button pattern: Enter, Space
 * or an arrow key opens it on the value in effect, the arrow keys, Home and End move, Enter or Space
 * chooses, and Escape closes it, as focus leaving it by any route does; choosing or Escape returns
 * focus to the button.
 */
export function AppearanceMenu() {
  const { appearance, setAppearance } = useAppearance()
  const palette = usePublicPalette()
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([])
  const wrapperRef = useRef<HTMLDivElement>(null)
  const menuId = useId()
  const name = `Appearance: ${APPEARANCE_NAMES[appearance]}`

  useEffect(() => {
    if (open) itemRefs.current[active]?.focus()
  }, [open, active])

  // A press anywhere outside the control closes the menu, as it would any popup.
  useEffect(() => {
    if (!open) return
    const onPointerDown = (event: PointerEvent) => {
      if (!wrapperRef.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', onPointerDown)
    return () => document.removeEventListener('pointerdown', onPointerDown)
  }, [open])

  const openAt = (index: number) => {
    setActive(index)
    setOpen(true)
  }

  const close = () => {
    setOpen(false)
    buttonRef.current?.focus()
  }

  const choose = (value: Appearance) => {
    setAppearance?.(value)
    close()
  }

  const onButtonKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      openAt(APPEARANCES.indexOf(appearance))
    }
  }

  const onMenuKeyDown = (event: KeyboardEvent) => {
    const last = APPEARANCES.length - 1
    const moves: Record<string, number> = {
      ArrowDown: active === last ? 0 : active + 1,
      ArrowUp: active === 0 ? last : active - 1,
      Home: 0,
      End: last,
    }
    if (event.key in moves) {
      event.preventDefault()
      setActive(moves[event.key])
    } else if (event.key === 'Escape') {
      event.preventDefault()
      close()
    }
  }

  // Focus leaving the control closes the menu: Tab, a screen reader's cursor or a script. A press
  // outside is handled above, because a tap on a page's plain text does not move focus on iOS.
  const onBlur = (event: FocusEvent) => {
    if (!wrapperRef.current?.contains(event.relatedTarget)) setOpen(false)
  }

  return (
    <div ref={wrapperRef} onBlur={onBlur} style={{ position: 'relative' }}>
      <button
        ref={buttonRef}
        type="button"
        aria-label={name}
        title={name}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        disabled={!setAppearance}
        onClick={() => (open ? setOpen(false) : openAt(APPEARANCES.indexOf(appearance)))}
        onKeyDown={onButtonKeyDown}
        style={{
          display: 'grid',
          placeItems: 'center',
          width: 36,
          height: 36,
          borderRadius: 10,
          border: `1px solid ${palette.controlBorder}`,
          background: palette.pageBg,
          color: palette.text,
          cursor: setAppearance ? 'pointer' : 'default',
        }}
      >
        <Icon name={ICONS[appearance]} size={18} />
      </button>
      {open && (
        <div
          id={menuId}
          role="menu"
          aria-label="Appearance"
          onKeyDown={onMenuKeyDown}
          style={{
            position: 'absolute',
            top: 'calc(100% + 6px)',
            right: 0,
            minWidth: 150,
            padding: 4,
            borderRadius: 12,
            border: `1px solid ${palette.cardBorder}`,
            background: palette.pageBg,
            boxShadow: `0 12px 32px ${palette.cardShadow}`,
            display: 'grid',
            gap: 2,
          }}
        >
          {APPEARANCES.map((value, index) => {
            const checked = value === appearance
            return (
              <button
                key={value}
                ref={(el) => {
                  itemRefs.current[index] = el
                }}
                type="button"
                role="menuitemradio"
                aria-checked={checked}
                tabIndex={-1}
                onClick={() => choose(value)}
                onMouseEnter={() => setActive(index)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  padding: '8px 10px',
                  borderRadius: 8,
                  border: 'none',
                  background: index === active ? palette.accentSoft : 'transparent',
                  color: palette.text,
                  font: 'inherit',
                  fontSize: 14,
                  fontWeight: checked ? 700 : 500,
                  textAlign: 'left',
                  cursor: 'pointer',
                }}
              >
                <Icon name={ICONS[value]} size={16} />
                <span style={{ flex: 1 }}>{APPEARANCE_NAMES[value]}</span>
                <span style={{ width: 14, display: 'grid', placeItems: 'center' }}>
                  {checked && <Icon name="done" size={14} />}
                </span>
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
