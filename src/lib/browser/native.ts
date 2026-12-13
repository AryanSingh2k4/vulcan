import { inTauri, invoke } from "../tauri"

/** Rectangle in CSS pixels, relative to the main webview viewport. */
export interface BrowserBounds {
  x: number
  y: number
  width: number
  height: number
}

/** The native child webview only exists inside the Tauri shell. */
export function canUseNativeBrowser(): boolean {
  return inTauri()
}

export function boundsFromRect(rect: DOMRect): BrowserBounds {
  return { x: rect.left, y: rect.top, width: rect.width, height: rect.height }
}

export function isUsableBounds(bounds: BrowserBounds): boolean {
  return bounds.width >= 1 && bounds.height >= 1
}

export function sameBounds(a: BrowserBounds, b: BrowserBounds): boolean {
  return a.x === b.x && a.y === b.y && a.width === b.width && a.height === b.height
}

/** Create the child webview, or navigate the existing one and show it. */
export async function showNativeBrowser(url: string, bounds: BrowserBounds): Promise<void> {
  await invoke("browser_show", { url, ...bounds })
}

/** Move/resize the child webview; a no-op when it has not been created yet. */
export async function setNativeBrowserBounds(bounds: BrowserBounds): Promise<void> {
  await invoke("browser_set_bounds", { ...bounds })
}

/** Hide the child webview while keeping the loaded page alive. */
export async function hideNativeBrowser(): Promise<void> {
  await invoke("browser_hide")
}

/** Tauri rejects string errors, so surface them verbatim instead of a generic message. */
export function browserErrorMessage(error: unknown): string {
  if (typeof error === "string" && error.trim()) return error
  if (error instanceof Error && error.message) return error.message
  return "The embedded browser could not open this page."
}
