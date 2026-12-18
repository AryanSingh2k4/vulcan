import type { DiffFile, DiffLine } from "../../../lib/data/types"
import type { ReviewComment } from "../../../lib/db/types"

export const STATUS_LETTER: Record<DiffFile["status"], string> = {
  modified: "M",
  added: "A",
  deleted: "D",
  renamed: "R",
}

export const STATUS_LABEL: Record<DiffFile["status"], string> = {
  modified: "Modified",
  added: "Added",
  deleted: "Deleted",
  renamed: "Renamed",
}

export const STATUS_TONE: Record<DiffFile["status"], string> = {
  modified: "text-warning",
  added: "text-success",
  deleted: "text-destructive",
  renamed: "text-info",
}

export interface DiffStats {
  additions: number
  deletions: number
}

export function diffStats(files: readonly DiffFile[]): DiffStats {
  return files.reduce<DiffStats>(
    (total, file) => ({
      additions: total.additions + file.additions,
      deletions: total.deletions + file.deletions,
    }),
    { additions: 0, deletions: 0 },
  )
}

/**
 * Keep the per-file commit selection in sync with the current diff.
 *
 * Files that survived from `previous` keep their checked state; newly seen
 * files default to selected so a fresh diff is ready to commit.
 */
export function reconcileSelection(
  previous: Record<string, boolean> | null | undefined,
  paths: readonly string[],
): Record<string, boolean> {
  const next: Record<string, boolean> = {}
  for (const path of paths) {
    next[path] = previous && path in previous ? previous[path] !== false : true
  }
  return next
}

export function selectedPathsFor(
  selection: Record<string, boolean>,
  paths: readonly string[],
): string[] {
  return paths.filter((path) => selection[path] !== false)
}

/**
 * 1-based line number a diff line points at in the new file (or the old file
 * for removals). `undefined` for hunk headers.
 */
export function commentAnchorLine(line: DiffLine): number | undefined {
  if (line.type === "hunk") return undefined
  if (line.type === "remove") return line.oldNumber ?? line.newNumber
  return line.newNumber ?? line.oldNumber
}

/**
 * Find the diff row a comment anchors to. Prefer the new-file line number so
 * a comment on line N lands on the surviving/added version of that line, and
 * fall back to the old-file number for removed lines.
 */
export function findCommentLineIndex(lines: readonly DiffLine[], line: number): number {
  let fallback = -1
  for (let index = 0; index < lines.length; index += 1) {
    const entry = lines[index]
    if (entry.type === "hunk") continue
    if (entry.newNumber === line) return index
    if (fallback < 0 && entry.oldNumber === line) fallback = index
  }
  return fallback
}

export interface FileCommentProjection {
  fileLevel: ReviewComment[]
  /** Comments keyed by the index of the diff row they render after. */
  inline: Map<number, ReviewComment[]>
  /** Line comments whose line is not present in the current diff. */
  unplaced: ReviewComment[]
}

export function partitionFileComments(
  file: DiffFile,
  comments: readonly ReviewComment[],
): FileCommentProjection {
  const fileLevel: ReviewComment[] = []
  const inline = new Map<number, ReviewComment[]>()
  const unplaced: ReviewComment[] = []

  for (const comment of comments) {
    if (comment.path !== file.path) continue
    if (comment.line === undefined) {
      fileLevel.push(comment)
      continue
    }
    const index = findCommentLineIndex(file.lines, comment.line)
    if (index < 0) {
      unplaced.push(comment)
      continue
    }
    const bucket = inline.get(index)
    if (bucket) bucket.push(comment)
    else inline.set(index, [comment])
  }

  return { fileLevel, inline, unplaced }
}

export function commentsForMissingPaths(
  files: readonly DiffFile[],
  comments: readonly ReviewComment[],
): ReviewComment[] {
  const paths = new Set(files.map((file) => file.path))
  return comments.filter((comment) => !paths.has(comment.path))
}

export function formatCommentTime(value: string, now: Date = new Date()): string {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ""
  const time = date.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" })
  if (date.toDateString() === now.toDateString()) return time
  const sameYear = date.getFullYear() === now.getFullYear()
  const day = date.toLocaleDateString(
    undefined,
    sameYear
      ? { month: "short", day: "numeric" }
      : { year: "numeric", month: "short", day: "numeric" },
  )
  return `${day} ${time}`
}

export function shortHash(hash: string): string {
  const trimmed = hash.trim()
  return trimmed.length > 7 ? trimmed.slice(0, 7) : trimmed
}
