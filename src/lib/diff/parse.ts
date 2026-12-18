import type { DiffFile, DiffLine } from "../data/types"

export interface PatchFileInput {
  file: string
  patch: string
  additions?: number
  deletions?: number
  status?: "added" | "deleted" | "modified"
}

interface HunkHeader {
  oldStart: number
  oldCount: number
  newStart: number
  newCount: number
}

/**
 * Matches `@@ -oldStart[,oldCount] +newStart[,newCount] @@` and ignores any
 * trailing section heading (for example `@@ ... @@ function main()`).
 * A missing count means one line, per the unified diff format.
 */
const HUNK_HEADER = /^@@\s*-(\d+)(?:,(\d+))?\s+\+(\d+)(?:,(\d+))?\s*@@/

function parseHunkHeader(line: string): HunkHeader | null {
  const match = HUNK_HEADER.exec(line.trim())
  if (!match) return null

  const oldCountRaw = match[2] as string | undefined
  const newCountRaw = match[4] as string | undefined

  return {
    oldStart: Number(match[1]),
    oldCount: oldCountRaw === undefined ? 1 : Number(oldCountRaw),
    newStart: Number(match[3]),
    newCount: newCountRaw === undefined ? 1 : Number(newCountRaw),
  }
}

/**
 * Split a patch into lines without inventing an extra blank line for the
 * trailing newline. Patches that end without a newline keep their final line.
 */
function splitPatchLines(patch: string): string[] {
  const normalized = patch.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n")
  const lines = normalized.split("\n")

  if (lines.length > 0 && lines[lines.length - 1] === "") {
    lines.pop()
  }

  return lines
}

function inferStatus(additions: number, deletions: number): DiffFile["status"] {
  if (deletions === 0 && additions > 0) return "added"
  if (additions === 0 && deletions > 0) return "deleted"
  return "modified"
}

export function parsePatchFile(input: PatchFileInput): DiffFile {
  const lines: DiffLine[] = []
  let additions = 0
  let deletions = 0
  let inHunk = false
  let oldNumber = 0
  let newNumber = 0

  for (const rawLine of splitPatchLines(input.patch)) {
    const header = parseHunkHeader(rawLine)

    if (header) {
      inHunk = true
      oldNumber = header.oldStart
      newNumber = header.newStart
      lines.push({ type: "hunk", content: rawLine.trim() })
      continue
    }

    // Ignore everything outside a hunk (`diff --git`, `index`, `---`/`+++`).
    if (!inHunk) continue

    // "\ No newline at end of file" is metadata, not a content line.
    if (rawLine.startsWith("\\")) continue

    if (rawLine.startsWith("+")) {
      lines.push({ type: "add", newNumber, content: rawLine.slice(1) })
      newNumber += 1
      additions += 1
      continue
    }

    if (rawLine.startsWith("-")) {
      lines.push({ type: "remove", oldNumber, content: rawLine.slice(1) })
      oldNumber += 1
      deletions += 1
      continue
    }

    if (rawLine.startsWith(" ")) {
      lines.push({ type: "context", oldNumber, newNumber, content: rawLine.slice(1) })
    } else {
      // Unknown/malformed lines are treated as context so parsing never throws.
      lines.push({ type: "context", oldNumber, newNumber, content: rawLine })
    }

    oldNumber += 1
    newNumber += 1
  }

  const finalAdditions = input.additions ?? additions
  const finalDeletions = input.deletions ?? deletions

  return {
    path: input.file,
    status: input.status ?? inferStatus(finalAdditions, finalDeletions),
    additions: finalAdditions,
    deletions: finalDeletions,
    lines,
    ...(input.patch ? { patch: input.patch } : {}),
  }
}

export function parsePatchFiles(files: PatchFileInput[]): DiffFile[] {
  return files.map(parsePatchFile)
}
