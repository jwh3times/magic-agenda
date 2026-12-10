import { useSettingsContext } from '../data/SettingsProvider'
import { Toast } from './Toast'

/**
 * Says a settings save was refused by the database (#773). `useSettings` has already put the
 * settings back to what the server holds; without this the user would see their choice undone
 * with no reason given.
 *
 * Mounted beside `<Routes>` rather than on one page, because a save can come from Settings or
 * from the Board's theme switcher, and the user should hear about it where they made it, not on
 * their next visit to Settings.
 */
export function SettingsSaveRefused() {
  const { saveRefused, dismissSaveRefused } = useSettingsContext()
  if (!saveRefused) return null
  return (
    <Toast
      message="Your last settings change wasn’t saved, so it has been undone."
      duration={10000}
      onDismiss={dismissSaveRefused}
    />
  )
}
