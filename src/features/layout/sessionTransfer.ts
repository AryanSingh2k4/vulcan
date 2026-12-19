/**
 * Pure helpers for exporting, importing and moving engine sessions.
 *
 * Kept free of React/DOM/Tauri imports so the formatting and validation rules
 * can be unit tested directly.
 */

export const SESSION_FILE_EXTENSION = ".vulcan-session.json"
export const SESSION_FILE_FILTER_NAME = "Vulcan session"

export interface SessionTransferInfo {
  id: string
  projectID: string
  location: { directory: string }
  title?: string
  [key: string]: unknown
}

export interface SessionTransferData {
  info: SessionTransferInfo
  messages: unknown[]
}

export type SessionTransferValidation =
  | { ok: true; data: SessionTransferData }
  | { ok: false; error: string }

const INVALID_FILENAME_CHARS = /[<>:"/\\|?*]/g
const WINDOWS_RESERVED_NAME = /^(con|prn|aux|nul|com[1-9]|lpt[1-9])$/i
const MAX_FILENAME_BASE_LENGTH = 80

function stripControlChars(value: string): string {
  let result = ""
  for (const char of value) {
    if (char.charCodeAt(0) >= 32) result += char
  }
  return result
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0
}

/** Builds a safe `<title>.vulcan-session.json` filename for the save dialog. */
export function safeExportFilename(title: string): string {
  let base = stripControlChars(String(title ?? ""))
    .replace(INVALID_FILENAME_CHARS, " ")
    .replace(/\s+/g, " ")
    .replace(/^[\s.]+/, "")
    .slice(0, MAX_FILENAME_BASE_LENGTH)
    .replace(/[\s.]+$/, "")
  if (!base) base = "vulcan-session"
  if (WINDOWS_RESERVED_NAME.test(base)) base = `${base}-session`
  return `${base}${SESSION_FILE_EXTENSION}`
}

/** Serializes the exact engine transfer payload `{ info, messages }`, pretty-printed. */
export function serializeSessionExport(payload: { info: unknown; messages: unknown[] }): string {
  return JSON.stringify(payload, null, 2)
}

/** Normalizes a folder path for same-folder comparisons (Windows-style, case-insensitive). */
export function normalizeDirectoryPath(value: string): string {
  const trimmed = String(value ?? "")
    .trim()
    .replace(/\\/g, "/")
  if (!trimmed) return ""
  const collapsed = trimmed.replace(/\/+/g, "/")
  const withoutTrailing = collapsed.length > 1 ? collapsed.replace(/\/+$/, "") : collapsed
  return withoutTrailing.toLowerCase()
}

export function isSameDirectory(left?: string | null, right?: string | null): boolean {
  if (!left || !right) return false
  const normalizedLeft = normalizeDirectoryPath(left)
  const normalizedRight = normalizeDirectoryPath(right)
  return normalizedLeft.length > 0 && normalizedLeft === normalizedRight
}

/** Returns the final path segment (file or folder name) from a native or POSIX path. */
export function pathBaseName(path: string): string {
  const parts = String(path ?? "")
    .split(/[\\/]/)
    .filter(Boolean)
  return parts[parts.length - 1] ?? ""
}

/** Validates a parsed session export payload and returns a readable error when invalid. */
export function validateSessionTransfer(value: unknown): SessionTransferValidation {
  if (!isRecord(value)) {
    return {
      ok: false,
      error:
        'This file is not a Vulcan session export: expected a JSON object with "info" and "messages".',
    }
  }
  const info = value.info
  if (!isRecord(info)) {
    return { ok: false, error: 'This session export is missing its "info" object.' }
  }
  if (!isNonEmptyString(info.id)) {
    return { ok: false, error: "This session export is missing a valid session id (info.id)." }
  }
  if (!isNonEmptyString(info.projectID)) {
    return {
      ok: false,
      error: "This session export is missing a valid project id (info.projectID).",
    }
  }
  const location = info.location
  if (!isRecord(location)) {
    return { ok: false, error: "This session export is missing its folder info (info.location)." }
  }
  if (!isNonEmptyString(location.directory)) {
    return {
      ok: false,
      error: "This session export is missing a valid folder path (info.location.directory).",
    }
  }
  const messages = value.messages
  if (!Array.isArray(messages)) {
    return { ok: false, error: 'This session export is missing its "messages" list.' }
  }
  for (let index = 0; index < messages.length; index += 1) {
    const message = messages[index]
    if (!isRecord(message)) {
      return {
        ok: false,
        error: `Message ${index + 1} in the session export is not an object.`,
      }
    }
    if (!isNonEmptyString(message.id)) {
      return {
        ok: false,
        error: `Message ${index + 1} in the session export is missing an id.`,
      }
    }
  }
  return { ok: true, data: { info: info as SessionTransferInfo, messages } }
}

/** Parses a session export JSON string and validates its structure. */
export function parseSessionJson(text: string): SessionTransferValidation {
  if (!text.trim()) {
    return { ok: false, error: "The selected file is empty." }
  }
  let parsed: unknown
  try {
    parsed = JSON.parse(text)
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error)
    return { ok: false, error: `The selected file is not valid JSON: ${reason}` }
  }
  return validateSessionTransfer(parsed)
}

/** Human-readable title for a validated session export. */
export function sessionTransferTitle(data: SessionTransferData): string {
  const title = typeof data.info.title === "string" ? data.info.title.trim() : ""
  return title || "Untitled session"
}

/**
 * Resolves the session id the engine assigned on import. The engine may return
 * the session info directly or wrapped in a `data` envelope; if no id is
 * present, fall back to the id from the imported payload.
 */
export function resolveImportedSessionId(result: unknown, fallbackId: string): string {
  const candidate =
    isRecord(result) && isRecord(result.data) && typeof result.data.id === "string"
      ? result.data
      : result
  if (isRecord(candidate) && isNonEmptyString(candidate.id)) return candidate.id
  return fallbackId
}
