import type {
  EngineContextBucket,
  EngineInboxItem,
} from "../../lib/engine/extras"

/* -------------------------------------------------------------------------- */
/* Attachments                                                                */
/* -------------------------------------------------------------------------- */

export interface AttachmentFile {
  /** Original local path (or browser file name). */
  path: string
  /** `file://` URI handed to the engine prompt. */
  uri: string
  /** Short display name shown in chips and transcripts. */
  name: string
}

export function fileNameFromPath(path: string): string {
  const trimmed = path.trim()
  if (!trimmed) return ""
  const normalized = trimmed.replace(/\\/g, "/").replace(/\/+$/, "")
  const segment = normalized.split("/").pop() ?? ""
  return segment || trimmed
}

export function fileNameFromUri(uri: string): string {
  const withoutQuery = uri.split(/[?#]/, 1)[0] ?? uri
  const segment = withoutQuery.replace(/\/+$/, "").split("/").pop() ?? ""
  try {
    return decodeURIComponent(segment) || uri
  } catch {
    return segment || uri
  }
}

/**
 * Convert a local filesystem path to a `file://` URI the engine accepts.
 *
 * - Windows drive paths preserve the drive letter: `C:\a b\c.txt` →
 *   `file:///C:/a%20b/c.txt`
 * - UNC paths become `file://server/share/...`
 * - POSIX absolute paths become `file:///...`
 * - Every path segment is percent-encoded; separators are not.
 */
export function fileUriFromPath(rawPath: string): string {
  const trimmed = rawPath.trim()
  if (!trimmed) throw new Error("Cannot attach an empty file path.")

  let normalized = trimmed.replace(/\\/g, "/")

  // Extended-length Windows prefixes.
  if (normalized.startsWith("//?/UNC/")) {
    normalized = `//${normalized.slice("//?/UNC/".length)}`
  } else if (normalized.startsWith("//?/")) {
    normalized = normalized.slice("//?/".length)
  }

  // UNC path: //server/share/path
  if (normalized.startsWith("//")) {
    const parts = normalized.slice(2).split("/").filter((part) => part.length > 0)
    if (parts.length === 0) throw new Error(`Invalid file path: ${rawPath}`)
    const [host, ...rest] = parts
    const encodedRest = rest.map(encodeURIComponent).join("/")
    return `file://${encodeURIComponent(host)}${encodedRest ? `/${encodedRest}` : ""}`
  }

  // Windows drive path: C:/path (or C:\ path before normalization).
  const driveMatch = /^([A-Za-z]):(?:\/(.*))?$/.exec(normalized)
  if (driveMatch) {
    const drive = driveMatch[1]
    const rest = (driveMatch[2] ?? "").split("/").filter((part) => part.length > 0)
    const encodedRest = rest.map(encodeURIComponent).join("/")
    return `file:///${drive}:/${encodedRest}`
  }

  // POSIX absolute path.
  if (normalized.startsWith("/")) {
    const rest = normalized.split("/").filter((part) => part.length > 0)
    return `file:///${rest.map(encodeURIComponent).join("/")}`
  }

  // Relative path (used by the browser file-input fallback).
  const rest = normalized.split("/").filter((part) => part.length > 0)
  if (rest.length === 0) throw new Error(`Invalid file path: ${rawPath}`)
  return `file:///${rest.map(encodeURIComponent).join("/")}`
}

export function attachmentFromPath(path: string): AttachmentFile {
  const trimmed = path.trim()
  const uri = fileUriFromPath(trimmed)
  return {
    path: trimmed,
    uri,
    name: fileNameFromPath(trimmed) || fileNameFromUri(uri),
  }
}

export function mergeAttachments(
  existing: AttachmentFile[],
  incoming: AttachmentFile[],
): AttachmentFile[] {
  const seen = new Set(existing.map((item) => item.uri))
  const merged = [...existing]
  for (const item of incoming) {
    if (seen.has(item.uri)) continue
    seen.add(item.uri)
    merged.push(item)
  }
  return merged
}

/* -------------------------------------------------------------------------- */
/* Context usage                                                              */
/* -------------------------------------------------------------------------- */

function formatScaled(value: number, suffix: string): string {
  const rounded = value >= 100 ? Math.round(value) : Number(value.toFixed(1))
  if (rounded >= 1000) return `1${suffix === "k" ? "M" : "B"}`
  return `${rounded}${suffix}`
}

export function formatTokenCount(value: number): string {
  if (!Number.isFinite(value) || value <= 0) return "0"
  if (value < 1000) return String(Math.round(value))
  if (value < 1_000_000) return formatScaled(value / 1000, "k")
  if (value < 1_000_000_000) return formatScaled(value / 1_000_000, "M")
  return formatScaled(value / 1_000_000_000, "B")
}

/** Return the rounded percentage of the context window, or null when the limit is unknown. */
export function contextPercent(estimatedTotal: number, limit: number): number | null {
  if (!Number.isFinite(estimatedTotal) || !Number.isFinite(limit) || limit <= 0) return null
  if (estimatedTotal <= 0) return 0
  return Math.round((estimatedTotal / limit) * 100)
}

export type ContextLevel = "normal" | "warning" | "danger"

export function contextLevel(
  estimatedTotal: number,
  window:
    | { limit?: number | null; compactionTrigger?: number | null }
    | null
    | undefined,
): ContextLevel {
  const limit = window?.limit ?? 0
  if (!Number.isFinite(estimatedTotal) || !Number.isFinite(limit) || limit <= 0) {
    return "normal"
  }
  const trigger = window?.compactionTrigger
  if (
    typeof trigger === "number" &&
    Number.isFinite(trigger) &&
    trigger > 0 &&
    trigger <= limit
  ) {
    if (estimatedTotal >= trigger) return "danger"
    if (estimatedTotal >= trigger * 0.85) return "warning"
  }
  const percent = (estimatedTotal / limit) * 100
  if (percent >= 90) return "danger"
  if (percent >= 75) return "warning"
  return "normal"
}

export function sortContextBuckets(
  buckets: EngineContextBucket[] | undefined,
): EngineContextBucket[] {
  return [...(buckets ?? [])]
    .filter((bucket) => Number.isFinite(bucket.tokens) && bucket.tokens > 0)
    .sort((left, right) => right.tokens - left.tokens)
}

/* -------------------------------------------------------------------------- */
/* Inbox                                                                      */
/* -------------------------------------------------------------------------- */

export type PromptDelivery = "steer" | "queue"

export function toggleDelivery(delivery: string | undefined): PromptDelivery {
  return delivery === "steer" ? "queue" : "steer"
}

export function inboxDeliveryLabel(delivery: string | undefined): string {
  return delivery === "queue" ? "Queue" : "Steer"
}

export function inboxItemText(item: EngineInboxItem): string {
  const text = item.payload?.text?.trim()
  if (text) return text
  const description = item.payload?.description?.trim()
  if (description) return description
  return item.type?.trim() || "Queued message"
}
