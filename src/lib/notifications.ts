/**
 * Desktop notifications for Needs-you events.
 *
 * Uses `@tauri-apps/plugin-notification` inside the desktop app (with a Web
 * Notification fallback in the browser preview). Failures are ignored: a
 * missing notification must never block the engine event that triggered it.
 */
import { inTauri } from "./tauri"

let permissionRequested = false

async function ensurePermission(): Promise<boolean> {
  try {
    if (inTauri()) {
      const plugin = await import("@tauri-apps/plugin-notification")
      let granted = await plugin.isPermissionGranted()
      if (!granted && !permissionRequested) {
        permissionRequested = true
        granted = (await plugin.requestPermission()) === "granted"
      }
      return granted
    }
    if (typeof Notification === "undefined") return false
    if (Notification.permission === "granted") return true
    if (Notification.permission === "denied") return false
    if (permissionRequested) return false
    permissionRequested = true
    return (await Notification.requestPermission()) === "granted"
  } catch {
    return false
  }
}

/** Ask for notification permission once the engine is connected. */
export async function primeNotifications(): Promise<void> {
  await ensurePermission()
}

/** Show a desktop notification. */
export async function notifyDesktop(title: string, body: string): Promise<void> {
  if (!(await ensurePermission())) return
  try {
    if (inTauri()) {
      const plugin = await import("@tauri-apps/plugin-notification")
      plugin.sendNotification({ title, body })
      return
    }
    if (typeof Notification !== "undefined") {
      new Notification(title, { body })
    }
  } catch {
    // Notifications are best-effort.
  }
}
