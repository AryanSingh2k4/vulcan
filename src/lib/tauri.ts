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
