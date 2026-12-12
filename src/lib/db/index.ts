/**
 * Public entry point for Vulcan's local persistence layer.
 *
 * Import from `@/lib/db` (or the matching relative path). All functions are
 * async and safe to call in the browser: they degrade to `localStorage` when
 * SQLite is not available.
 */
export * from "./vulcan"
export type * from "./types"
