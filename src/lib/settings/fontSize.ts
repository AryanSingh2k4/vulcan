export const UI_FONT_SIZE_STORAGE_KEY = "vulcan:ui-font-size"
export const DEFAULT_UI_FONT_SIZE = 14
export const MIN_UI_FONT_SIZE = 12
export const MAX_UI_FONT_SIZE = 20

export function normalizeUiFontSize(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value)
    ? Math.min(MAX_UI_FONT_SIZE, Math.max(MIN_UI_FONT_SIZE, Math.round(value)))
    : DEFAULT_UI_FONT_SIZE
}

export function readStoredUiFontSize(): number {
  try {
    const raw = window.localStorage.getItem(UI_FONT_SIZE_STORAGE_KEY)
    if (raw === null || raw.trim() === "") return DEFAULT_UI_FONT_SIZE
    const stored = Number(raw)
    if (!Number.isFinite(stored)) return DEFAULT_UI_FONT_SIZE
    // Legacy builds clamped a fresh profile to 10px. Treat anything below the
    // readable floor as that bug and migrate it to the default.
    if (stored < MIN_UI_FONT_SIZE) return DEFAULT_UI_FONT_SIZE
    return normalizeUiFontSize(stored)
  } catch {
    return DEFAULT_UI_FONT_SIZE
  }
}

/**
 * Only the UI font token is written. The root html font size must never be
 * mutated: icons, spacing and radii are rem-based and must not scale.
 */
export function applyUiFontSize(fontSizePx: number): void {
  document.documentElement.style.setProperty(
    "--ui-font-size",
    `${normalizeUiFontSize(fontSizePx)}px`,
  )
  try {
    window.localStorage.setItem(
      UI_FONT_SIZE_STORAGE_KEY,
      String(normalizeUiFontSize(fontSizePx)),
    )
  } catch {
    // Persistence is best-effort (private browsing / storage disabled).
  }
}

export function applyStoredUiFontSize(): void {
  applyUiFontSize(readStoredUiFontSize())
}
