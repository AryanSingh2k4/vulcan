/**
 * Raw filesystem / git-status helpers for the isolated OpenCode engine.
 *
 * The generated `@opencode/client` SDK does not expose the `fs` and `vcs`
 * HTTP groups, so these helpers talk to the same engine origin directly. They
 * reuse the connection information produced by `startLocalEngine()` rather
 * than hard-coding a port.
 *
 * Every request is scoped with `location[directory]`, which is how the engine
 * pins filesystem access to a workspace root.
 */
import type { EngineStatus } from "../data/types"
import type { EngineConnection } from "./types"

export interface FsEntry {
  /** Path exactly as returned by the engine (relative to the location root). */
  path: string
  type: "file" | "directory"
}

export type VcsStatusKind = "added" | "deleted" | "modified"

export interface VcsFileStatus {
  file: string
  additions: number
  deletions: number
  status: VcsStatusKind
}

interface FsListPayload {
  location?: { directory?: string }
  data?: Array<{ path?: unknown; type?: unknown }>
}

interface VcsStatusPayload {
  location?: { directory?: string }
  data?: Array<{
    file?: unknown
    additions?: unknown
    deletions?: unknown
    status?: unknown
  }>
}

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

function isAbortError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "name" in error &&
    (error as { name?: unknown }).name === "AbortError"
  )
}

/** Builds the Basic-auth header the engine expects (username is always `opencode`). */
function authHeaders(password?: string): Record<string, string> {
  if (!password) return {}
  try {
    return { Authorization: `Basic ${btoa(`opencode:${password}`)}` }
  } catch (cause) {
    throw new Error(
      "OpenCode passwords must contain only ASCII characters (Basic auth is base64-encoded).",
      { cause },
    )
  }
}

/** Creates an absolute URL for an engine endpoint without doubling slashes. */
function engineUrl(connection: EngineConnection, pathname: string): URL {
  const base = connection.baseUrl.trim().replace(/\/+$/, "")
  if (!base) throw new Error("The engine connection has no base URL.")
  return new URL(`${base}${pathname.startsWith("/") ? pathname : `/${pathname}`}`)
}

function scopedUrl(
  connection: EngineConnection,
  pathname: string,
  directory: string,
): URL {
  const url = engineUrl(connection, pathname)
  url.searchParams.set("location[directory]", directory)
  return url
}

async function request(
  connection: EngineConnection,
  url: URL,
  signal?: AbortSignal,
): Promise<Response> {
  let response: Response
  try {
    response = await fetch(url, { headers: authHeaders(connection.password), signal })
  } catch (cause) {
    if (isAbortError(cause)) throw cause
    throw new Error(`Could not reach the engine at ${connection.baseUrl}: ${messageOf(cause)}`, {
      cause,
    })
  }

  if (!response.ok) {
    const detail = await response.text().catch(() => "")
    const trimmed = detail.trim()
    const suffix = trimmed ? `: ${trimmed.slice(0, 200)}` : ""
    throw new Error(`Engine file request failed (${response.status})${suffix}`)
  }

  return response
}

async function readJson<T>(response: Response): Promise<T> {
  try {
    return (await response.json()) as T
  } catch (cause) {
    throw new Error(`The engine returned invalid JSON: ${messageOf(cause)}`, { cause })
  }
}

/**
 * Lists one directory.
 *
 * `path` is relative to `directory` and may be empty for the workspace root.
 * The engine returns directory entries with a trailing separator.
 */
export async function listDirectory(
  connection: EngineConnection,
  directory: string,
  path = "",
  signal?: AbortSignal,
): Promise<FsEntry[]> {
  const url = scopedUrl(connection, "/api/fs/list", directory)
  if (path.trim().length > 0) url.searchParams.set("path", path)

  const payload = await readJson<FsListPayload>(await request(connection, url, signal))
  const data = Array.isArray(payload.data) ? payload.data : []

  return data.flatMap((entry) => {
    if (typeof entry.path !== "string" || entry.path.length === 0) return []
    if (entry.type !== "file" && entry.type !== "directory") return []
    return [{ path: entry.path, type: entry.type } satisfies FsEntry]
  })
}

/**
 * Reads a file as raw bytes.
 *
 * The path is sent as a URL-encoded relative path. Backslashes are converted to
 * forward slashes because they are not valid path separators in a URL; the
 * value is otherwise passed through untouched.
 */
export async function readFileBytes(
  connection: EngineConnection,
  directory: string,
  relPath: string,
  signal?: AbortSignal,
): Promise<ArrayBuffer> {
  const encodedPath = relPath
    .replace(/\\/g, "/")
    .replace(/^\.\/+/, "")
    .split("/")
    .filter((segment) => segment.length > 0)
    .map((segment) => encodeURIComponent(segment))
    .join("/")

  const url = scopedUrl(connection, `/api/fs/read/${encodedPath}`, directory)
  const response = await request(connection, url, signal)
  return response.arrayBuffer()
}

/** Working-tree status for the workspace, one row per changed file. */
export async function gitStatus(
  connection: EngineConnection,
  directory: string,
  signal?: AbortSignal,
): Promise<VcsFileStatus[]> {
  const url = scopedUrl(connection, "/api/vcs/status", directory)
  const payload = await readJson<VcsStatusPayload>(await request(connection, url, signal))
  const data = Array.isArray(payload.data) ? payload.data : []

  return data.flatMap((entry) => {
    if (typeof entry.file !== "string" || entry.file.length === 0) return []
    if (entry.status !== "added" && entry.status !== "deleted" && entry.status !== "modified") {
      return []
    }
    return [
      {
        file: entry.file,
        additions: typeof entry.additions === "number" ? entry.additions : 0,
        deletions: typeof entry.deletions === "number" ? entry.deletions : 0,
        status: entry.status,
      } satisfies VcsFileStatus,
    ]
  })
}

/**
 * Adapts the store's engine status into an `EngineConnection`.
 *
 * This is the same information `bootstrapEngine()` hands to `createClient()`;
 * returning `null` keeps the file browser in its disconnected state instead of
 * guessing a URL.
 */
export function toEngineConnection(
  engine: Pick<EngineStatus, "connected" | "baseUrl" | "password">,
): EngineConnection | null {
  const baseUrl = engine.baseUrl?.trim()
  if (!engine.connected || !baseUrl) return null
  return { baseUrl, password: engine.password }
}
