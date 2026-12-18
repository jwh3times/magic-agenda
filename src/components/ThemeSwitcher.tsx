import { THEME_OPTIONS } from '../lib/displayNames'
import { useTheme } from '../theme/ThemeProvider'
import { segWrapStyle, themeBtnStyle, swatchStyle } from '../theme/chrome'
import type { ThemeName } from '../types/task'

const SWATCHES: Record<ThemeName, string> = {
  cork: '#caa46b',
  brutal: '#CD4128',
  glass: '#7452ff',
}

export function ThemeSwitcher() {
  const { theme, setTheme, conf } = useTheme()
  return (
    // The names are spelled out in full, so on a narrow phone the buttons wrap onto a second row
    // rather than the names being cut short (#800).
    <div style={{ ...segWrapStyle(theme), flexWrap: 'wrap' }}>
      {THEME_OPTIONS.map((t) => (
        <button
          key={t.key}
          type="button"
          onClick={() => setTheme(t.key)}
          style={themeBtnStyle(theme, conf, theme === t.key)}
        >
          <span style={swatchStyle(SWATCHES[t.key])} />
          {t.label}
        </button>
      ))}
    </div>
  )
}
