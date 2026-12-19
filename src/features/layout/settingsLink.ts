import { useVulcanStore } from "../../lib/store/useVulcanStore"

/** Settings sections that other surfaces can deep-link to. */
export type SettingsDeepLinkSection =
  | "general"
  | "appearance"
  | "models"
  | "providers"
  | "browser"
  | "shortcuts"
  | "subagents"
  | "permissions"
  | "usage"
  | "mcp"
  | "skills"
  | "commands"
  | "plugins"
  | "automations"
  | "websearch"
  | "secrets"
  | "projects"
  | "worktrees"
  | "about"

/**
 * Open the Settings view on a specific section.
 *
 * The event contract is shared with SettingsPage: switch the view, then emit
 * `vulcan:open-settings` with the section id. The event is emitted
 * synchronously for listeners that are already mounted and once more on the
 * next task so a listener registered by SettingsPage on mount still receives
 * the deep link.
 */
export function openSettingsSection(section: SettingsDeepLinkSection) {
  useVulcanStore.getState().setView("settings")
  if (typeof window === "undefined") return
  const dispatch = () => {
    window.dispatchEvent(new CustomEvent("vulcan:open-settings", { detail: section }))
  }
  dispatch()
  window.setTimeout(dispatch, 0)
}
