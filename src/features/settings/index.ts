import { applyStoredUiFontSize } from "../../lib/settings/fontSize"
import {
  applyStoredThemeMode,
  subscribeToSystemTheme,
} from "../../lib/settings/theme"

// Settings owns the appearance preferences. Apply them as soon as the app
// shell imports this module so a persisted theme/font size survives reloads
// even when the settings view has not been opened yet.
applyStoredThemeMode()
applyStoredUiFontSize()
subscribeToSystemTheme()

export { SettingsView } from "./SettingsView"
