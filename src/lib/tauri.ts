import { isTauri } from "@tauri-apps/api/core"

export function inTauri() {
  try {
    return isTauri()
  } catch {
    return false
  }
}

export async function invoke<T>(command: string, args?: Record<string, unknown>): Promise<T> {
  const api = await import("@tauri-apps/api/core")
  return api.invoke<T>(command, args)
}

export type WindowAction = "minimize" | "toggleMaximize" | "close"

export async function windowControl(action: WindowAction) {
  if (!inTauri()) return
  const { getCurrentWindow } = await import("@tauri-apps/api/window")
  const window = getCurrentWindow()
  if (action === "minimize") await window.minimize()
  if (action === "toggleMaximize") await window.toggleMaximize()
  if (action === "close") await window.close()
}
