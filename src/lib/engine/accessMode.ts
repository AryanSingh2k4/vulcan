/**
 * Permission posture for the private engine.
 *
 * `ask` is the safe default: every engine permission request becomes an
 * approval card and waits for the user. `full` auto-answers those requests with
 * `always`, so long unattended runs do not stall - the engine still enforces
 * its own permission layer, Vulcan just stops asking.
 */
export type AccessMode = "ask" | "full"

const STORAGE_KEY = "vulcan:access-mode"

export function readAccessMode(): AccessMode {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === "full" ? "full" : "ask"
  } catch {
    return "ask"
  }
}

export function writeAccessMode(mode: AccessMode): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, mode)
  } catch {
    // Preference persistence is best-effort.
  }
}
