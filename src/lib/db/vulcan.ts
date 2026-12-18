/**
 * Vulcan local persistence.
 *
 * Inside the desktop app SQLite (through `@tauri-apps/plugin-sql`) is the
 * source of truth. Every write is mirrored into `localStorage` so this module
 * keeps working in the browser, and reads fall back to that mirror whenever
 * SQLite is unavailable or a query fails. No function here throws: persistence
 * problems must never take down the UI.
 */
import type Database from "@tauri-apps/plugin-sql"
import { inTauri } from "../tauri"
import type { DismissibleNeed, ReviewComment } from "./types"

export type { Database }

/** Connection string registered with the Rust migrations in `src-tauri/src/lib.rs`. */
const DATABASE_PATH = "sqlite:vulcan.db"

const STORAGE_PREFIX = "vulcan.db."
const DISMISSED_KEY = "dismissed-needs"
const PINNED_KEY = "pinned-tasks"
const REVIEW_KEY = "review-comments"
const SETTINGS_KEY = "settings"

interface IdRow {
  id: string
}

interface TaskIdRow {
  task_id: string
}

interface ReviewCommentRow {
  id: string
  task_id: string
  path: string
  line: number | null
  body: string
  created_at: string
}

interface SettingRow {
  value: string
}

let cachedDatabase: Database | null = null
let pendingDatabase: Promise<Database | null> | null = null

/**
 * Open the app's SQLite database (once per session).
 *
 * Returns `null` in the browser, or when the desktop plugin cannot be loaded.
 * The plugin is imported dynamically so a plain web build never has to resolve
 * the Tauri-only module.
 */
export async function loadDatabase(): Promise<Database | null> {
  if (cachedDatabase) return cachedDatabase
  if (!inTauri()) return null
  if (!pendingDatabase) {
    pendingDatabase = (async () => {
      try {
        const plugin = await import("@tauri-apps/plugin-sql")
        const database = await plugin.default.load(DATABASE_PATH)
        cachedDatabase = database
        return database
      } catch (error) {
        console.warn(
          "[vulcan/db] SQLite is unavailable, falling back to localStorage",
          error,
        )
        return null
      } finally {
        pendingDatabase = null
      }
    })()
  }
  return pendingDatabase
}

/**
 * Run `run` against SQLite. Resolves to `null` when the database is missing or
 * the operation fails, which callers treat as "use the localStorage mirror".
 */
async function withDatabase<T>(
  run: (database: Database) => Promise<T>,
): Promise<T | null> {
  try {
    const database = await loadDatabase()
    if (!database) return null
    return await run(database)
  } catch (error) {
    console.warn(
      "[vulcan/db] SQLite operation failed, falling back to localStorage",
      error,
    )
    return null
  }
}

function readStorage(key: string): unknown {
  try {
    if (typeof localStorage === "undefined") return null
    const raw = localStorage.getItem(STORAGE_PREFIX + key)
    return raw === null ? null : (JSON.parse(raw) as unknown)
  } catch {
    return null
  }
}

function writeStorage(key: string, value: unknown): void {
  try {
    if (typeof localStorage === "undefined") return
    localStorage.setItem(STORAGE_PREFIX + key, JSON.stringify(value))
  } catch (error) {
    console.warn("[vulcan/db] unable to update the localStorage mirror", error)
  }
}

function readStoredIds(key: string): string[] {
  const value = readStorage(key)
  if (!Array.isArray(value)) return []
  return value.filter((item): item is string => typeof item === "string")
}

function readStoredComments(): ReviewComment[] {
  const value = readStorage(REVIEW_KEY)
  if (!Array.isArray(value)) return []
  return value.flatMap<ReviewComment>((item) => {
    if (!item || typeof item !== "object") return []
    const row = item as Record<string, unknown>
    if (
      typeof row.id !== "string" ||
      typeof row.taskId !== "string" ||
      typeof row.path !== "string" ||
      typeof row.body !== "string" ||
      typeof row.createdAt !== "string"
    ) {
      return []
    }
    const comment: ReviewComment = {
      id: row.id,
      taskId: row.taskId,
      path: row.path,
      body: row.body,
      createdAt: row.createdAt,
    }
    if (typeof row.line === "number") comment.line = row.line
    return [comment]
  })
}

function readStoredSettings(): Record<string, string> {
  const value = readStorage(SETTINGS_KEY)
  if (!value || typeof value !== "object" || Array.isArray(value)) return {}
  const settings: Record<string, string> = {}
  for (const [key, entry] of Object.entries(value)) {
    if (typeof entry === "string") settings[key] = entry
  }
  return settings
}

/** IDs of needs the user has dismissed. */
export async function listDismissedNeedIds(): Promise<string[]> {
  const rows = await withDatabase((database) =>
    database.select<IdRow[]>("SELECT id FROM needs WHERE dismissed = 1"),
  )
  if (rows) return rows.map((row) => row.id)
  return readStoredIds(DISMISSED_KEY)
}

/** Dismiss a need, persisting enough of it to restore/audit later. */
export async function dismissNeed(need: DismissibleNeed): Promise<void> {
  const dismissed = new Set(readStoredIds(DISMISSED_KEY))
  dismissed.add(need.id)
  writeStorage(DISMISSED_KEY, [...dismissed])

  await withDatabase((database) =>
    database.execute(
      `INSERT OR REPLACE INTO needs
         (id, task_id, kind, title, detail, created_at, dismissed)
       VALUES ($1, $2, $3, $4, $5, $6, 1)`,
      [
        need.id,
        need.taskId,
        need.kind,
        need.title,
        need.detail,
        need.createdAt,
      ],
    ),
  )
}

/** Clear a dismissal so the need surfaces again. */
export async function restoreNeed(id: string): Promise<void> {
  writeStorage(
    DISMISSED_KEY,
    readStoredIds(DISMISSED_KEY).filter((item) => item !== id),
  )

  await withDatabase((database) =>
    database.execute("DELETE FROM needs WHERE id = $1", [id]),
  )
}

/** IDs of tasks the user pinned. */
export async function listPinnedTaskIds(): Promise<string[]> {
  const rows = await withDatabase((database) =>
    database.select<TaskIdRow[]>(
      "SELECT task_id FROM task_preferences WHERE pinned = 1",
    ),
  )
  if (rows) return rows.map((row) => row.task_id)
  return readStoredIds(PINNED_KEY)
}

/**
 * Pin or unpin a task.
 *
 * The upsert only touches `pinned` and `updated_at`, so a previously stored
 * `archived` flag (or any future column with a default) is preserved.
 */
export async function setTaskPinned(
  taskId: string,
  pinned: boolean,
): Promise<void> {
  const pinnedIds = new Set(readStoredIds(PINNED_KEY))
  if (pinned) pinnedIds.add(taskId)
  else pinnedIds.delete(taskId)
  writeStorage(PINNED_KEY, [...pinnedIds])

  await withDatabase((database) =>
    database.execute(
      `INSERT INTO task_preferences (task_id, pinned, archived, updated_at)
       VALUES (
         $1,
         $2,
         COALESCE(
           (SELECT archived FROM task_preferences WHERE task_id = $1),
           0
         ),
         $3
       )
       ON CONFLICT(task_id) DO UPDATE SET
         pinned = excluded.pinned,
         updated_at = excluded.updated_at`,
      [taskId, pinned ? 1 : 0, new Date().toISOString()],
    ),
  )
}

/** Insert or update a review comment. Saving the same id twice replaces it. */
export async function saveReviewComment(comment: ReviewComment): Promise<void> {
  const comments = new Map(
    readStoredComments().map((item) => [item.id, item] as const),
  )
  comments.set(comment.id, comment)
  writeStorage(REVIEW_KEY, [...comments.values()])

  await withDatabase((database) =>
    database.execute(
      `INSERT OR REPLACE INTO review_comments
         (id, task_id, path, line, body, created_at)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [
        comment.id,
        comment.taskId,
        comment.path,
        comment.line ?? null,
        comment.body,
        comment.createdAt,
      ],
    ),
  )
}

/** Review comments for a task, oldest first. */
export async function listReviewComments(
  taskId: string,
): Promise<ReviewComment[]> {
  const rows = await withDatabase((database) =>
    database.select<ReviewCommentRow[]>(
      `SELECT id, task_id, path, line, body, created_at
       FROM review_comments
       WHERE task_id = $1
       ORDER BY created_at ASC, id ASC`,
      [taskId],
    ),
  )
  if (rows) {
    return rows.map((row) => {
      const comment: ReviewComment = {
        id: row.id,
        taskId: row.task_id,
        path: row.path,
        body: row.body,
        createdAt: row.created_at,
      }
      if (typeof row.line === "number") comment.line = row.line
      return comment
    })
  }
  return readStoredComments()
    .filter((comment) => comment.taskId === taskId)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
}

/** Delete a review comment by id. */
export async function deleteReviewComment(commentId: string): Promise<void> {
  writeStorage(
    REVIEW_KEY,
    readStoredComments().filter((comment) => comment.id !== commentId),
  )

  await withDatabase((database) =>
    database.execute("DELETE FROM review_comments WHERE id = $1", [commentId]),
  )
}

/** Read a persisted setting, or `null` when it has never been written. */
export async function getSetting(key: string): Promise<string | null> {
  const rows = await withDatabase((database) =>
    database.select<SettingRow[]>(
      "SELECT value FROM settings WHERE key = $1",
      [key],
    ),
  )
  if (rows) return rows[0]?.value ?? null
  return readStoredSettings()[key] ?? null
}

/** Persist a setting. Values are stored as text. */
export async function setSetting(key: string, value: string): Promise<void> {
  writeStorage(SETTINGS_KEY, { ...readStoredSettings(), [key]: value })

  await withDatabase((database) =>
    database.execute(
      `INSERT OR REPLACE INTO settings (key, value) VALUES ($1, $2)`,
      [key, value],
    ),
  )
}
