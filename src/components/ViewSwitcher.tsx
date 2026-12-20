import { useTheme } from '../theme/ThemeProvider'
import { segWrapStyle, viewBtnStyle } from '../theme/chrome'
import type { ViewOption } from '../lib/displayNames'
import type { ViewName } from '../types/task'
import { Icon } from './Icon'

export function ViewSwitcher({
  views,
  view,
  onChange,
  compact = false,
}: {
  views: readonly ViewOption[]
  view: ViewName
  onChange: (v: ViewName) => void
  /**
   * Icon-only buttons, named after their Views, for the phone toolbar's row, which also carries
   * the logo and two icons.
   */
  compact?: boolean
}) {
  const { theme, conf } = useTheme()
  return (
    <div style={segWrapStyle(theme)}>
      {views.map((v) => (
        <button
          key={v.key}
          type="button"
          onClick={() => onChange(v.key)}
          // Phones show the icon alone, so the View's name becomes the button's name and tooltip.
          aria-label={compact ? v.label : undefined}
          title={compact ? v.label : undefined}
          style={{
            ...viewBtnStyle(theme, conf, view === v.key),
            ...(compact && { padding: '6px', fontSize: '12px' }),
          }}
        >
          <Icon name={v.key} size={compact ? 16 : 14} />
          {!compact && v.label}
        </button>
      ))}
    </div>
  )
}
