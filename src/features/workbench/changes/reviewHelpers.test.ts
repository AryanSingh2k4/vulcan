import { describe, expect, it } from "vitest"
import type { DiffFile } from "../../../lib/data/types"
import type { ReviewComment } from "../../../lib/db/types"
import {
  commentAnchorLine,
  commentsForMissingPaths,
  diffStats,
  findCommentLineIndex,
  formatCommentTime,
  partitionFileComments,
  reconcileSelection,
  selectedPathsFor,
  shortHash,
} from "./reviewHelpers"

const file = (overrides: Partial<DiffFile> = {}): DiffFile => ({
  path: "src/example.ts",
  status: "modified",
  additions: 1,
  deletions: 1,
  lines: [
    { type: "hunk", content: "@@ -1,2 +1,2 @@" },
    { type: "context", oldNumber: 1, newNumber: 1, content: "alpha" },
    { type: "remove", oldNumber: 2, content: "beta" },
    { type: "add", newNumber: 2, content: "beta changed" },
    { type: "context", oldNumber: 3, newNumber: 3, content: "gamma" },
  ],
  ...overrides,
})

const comment = (overrides: Partial<ReviewComment> = {}): ReviewComment => ({
  id: "c1",
  taskId: "task-1",
  path: "src/example.ts",
  body: "Please adjust this",
  createdAt: "2026-12-18T10:00:00.000Z",
  ...overrides,
})

describe("diffStats", () => {
  it("sums additions and deletions across files", () => {
    expect(
      diffStats([
        file({ additions: 3, deletions: 1 }),
        file({ path: "src/other.ts", additions: 2, deletions: 4 }),
      ]),
    ).toEqual({ additions: 5, deletions: 5 })
  })

  it("returns zeros for an empty list", () => {
    expect(diffStats([])).toEqual({ additions: 0, deletions: 0 })
  })
})

describe("reconcileSelection", () => {
  it("selects every file by default", () => {
    expect(reconcileSelection(null, ["a.ts", "b.ts"])).toEqual({ "a.ts": true, "b.ts": true })
  })

  it("preserves existing choices, selects new files, and drops removed ones", () => {
    const previous = { "a.ts": false, "b.ts": true, "gone.ts": true }
    expect(reconcileSelection(previous, ["a.ts", "b.ts", "c.ts"])).toEqual({
      "a.ts": false,
      "b.ts": true,
      "c.ts": true,
    })
  })

  it("filters selected paths in file order", () => {
    const selection = reconcileSelection({ "a.ts": false }, ["a.ts", "b.ts", "c.ts"])
    expect(selectedPathsFor(selection, ["a.ts", "b.ts", "c.ts"])).toEqual(["b.ts", "c.ts"])
  })
})

describe("comment anchoring", () => {
  it("maps diff rows to their comment line number", () => {
    const lines = file().lines
    expect(commentAnchorLine(lines[0])).toBeUndefined()
    expect(commentAnchorLine(lines[1])).toBe(1)
    expect(commentAnchorLine(lines[2])).toBe(2)
    expect(commentAnchorLine(lines[3])).toBe(2)
  })

  it("prefers the new-file line when a removed and added line share a number", () => {
    const lines = file().lines
    expect(findCommentLineIndex(lines, 2)).toBe(3)
  })

  it("falls back to the old-file line for removals not in the new file", () => {
    const lines = [
      { type: "hunk" as const, content: "@@ -1,2 +1,1 @@" },
      { type: "context" as const, oldNumber: 1, newNumber: 1, content: "alpha" },
      { type: "remove" as const, oldNumber: 2, content: "beta" },
    ]
    expect(findCommentLineIndex(lines, 2)).toBe(2)
    expect(findCommentLineIndex(lines, 99)).toBe(-1)
  })
})

describe("partitionFileComments", () => {
  it("splits file-level, inline, unplaced, and unrelated comments", () => {
    const target = file()
    const comments = [
      comment({ id: "file", line: undefined }),
      comment({ id: "inline", line: 1 }),
      comment({ id: "unplaced", line: 99 }),
      comment({ id: "other", path: "src/other.ts", line: 1 }),
    ]
    const projection = partitionFileComments(target, comments)
    expect(projection.fileLevel.map((item) => item.id)).toEqual(["file"])
    expect(projection.inline.get(1)?.map((item) => item.id)).toEqual(["inline"])
    expect(projection.unplaced.map((item) => item.id)).toEqual(["unplaced"])
  })

  it("groups multiple comments on the same line", () => {
    const projection = partitionFileComments(file(), [
      comment({ id: "first", line: 3 }),
      comment({ id: "second", line: 3 }),
    ])
    expect(projection.inline.get(4)?.map((item) => item.id)).toEqual(["first", "second"])
  })

  it("returns comments on paths missing from the current diff", () => {
    const comments = [
      comment({ id: "kept", path: "src/example.ts" }),
      comment({ id: "missing", path: "src/deleted.ts" }),
    ]
    expect(commentsForMissingPaths([file()], comments).map((item) => item.id)).toEqual(["missing"])
  })
})

describe("formatting helpers", () => {
  it("returns an empty string for invalid timestamps", () => {
    expect(formatCommentTime("not-a-date")).toBe("")
  })

  it("formats same-day and older comments", () => {
    const now = new Date(2026, 11, 18, 14, 30)
    const sameDay = new Date(2026, 11, 18, 9, 5).toISOString()
    const earlier = new Date(2026, 11, 10, 9, 5).toISOString()
    const sameDayLabel = formatCommentTime(sameDay, now)
    const earlierLabel = formatCommentTime(earlier, now)
    expect(sameDayLabel.length).toBeGreaterThan(0)
    expect(earlierLabel).not.toBe(sameDayLabel)
    expect(earlierLabel).toContain(sameDayLabel)
  })

  it("shortens commit hashes to seven characters", () => {
    expect(shortHash("0123456789abcdef")).toBe("0123456")
    expect(shortHash("abc")).toBe("abc")
  })
})
