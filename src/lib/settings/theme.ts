export type ThemeMode = "system" | "zai-dark" | "zai-light"
export type ResolvedTheme = "dark" | "light"

export const THEME_STORAGE_KEY = "vulcan:theme"
export const DEFAULT_THEME_MODE: ThemeMode = "zai-dark"

export const THEME_OPTIONS: ReadonlyArray<{ value: ThemeMode; label: string }> = [
  { value: "system", label: "System" },
  { value: "zai-dark", label: "Zai Dark" },
  { value: "zai-light", label: "Zai Light" },
]

export function isThemeMode(value: unknown): value is ThemeMode {
  return value === "system" || value === "zai-dark" || value === "zai-light"
}

export function readStoredThemeMode(): ThemeMode {
  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY)
    return isThemeMode(stored) ? stored : DEFAULT_THEME_MODE
  } catch {
    return DEFAULT_THEME_MODE
  }
}

export function resolveThemeMode(mode: ThemeMode): ResolvedTheme {
  if (mode === "zai-light") return "light"
  if (mode === "zai-dark") return "dark"
  return window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light"
}

/**
 * Applies the theme to <html> and persists the user preference.
 * `data-theme` always receives the resolved light/dark value so the token
 * layers in index.css keep working; `data-theme-mode` keeps the intent.
 */
export function applyThemeMode(mode: ThemeMode): void {
  const resolved = resolveThemeMode(mode)
  const root = document.documentElement
  root.dataset.theme = resolved
  root.dataset.themeMode = mode
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, mode)
  } catch {
    // Persistence is best-effort (private browsing / storage disabled).
  }
  syncNativeWindowTheme(resolved)
}

/**
 * Keep the native Windows title bar in step with the in-app theme. Without
 * this, a dark Zai theme can sit under a light system title bar.
 */
function syncNativeWindowTheme(theme: ResolvedTheme): void {
  void import("../tauri")
    .then(async ({ inTauri }) => {
      if (!inTauri()) return
      const { getCurrentWindow } = await import("@tauri-apps/api/window")
      await getCurrentWindow().setTheme(theme)
    })
    .catch(() => {
      // The title bar theme is cosmetic; never break theme application.
    })
}

export function applyStoredThemeMode(): void {
  applyThemeMode(readStoredThemeMode())
}

/**
 * Keeps "System" in sync with the OS while Vulcan is running. The subscription
 * lives for the app lifetime (registered from the settings entry module).
 */
export function subscribeToSystemTheme(): () => void {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return () => undefined
  }
  const media = window.matchMedia("(prefers-color-scheme: dark)")
  const onChange = () => {
    if (readStoredThemeMode() === "system") applyThemeMode("system")
  }
  media.addEventListener("change", onChange)
  return () => media.removeEventListener("change", onChange)
}
