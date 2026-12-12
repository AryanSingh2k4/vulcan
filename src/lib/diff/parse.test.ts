// @ts-nocheck -- vitest is provided by the test runner and may not be installed when tsc runs.
import { describe, expect, it } from "vitest"
import { parsePatchFile, parsePatchFiles } from "./parse"

describe("parsePatchFile", () => {
  it("parses a simple single-hunk patch with context, removals, and additions", () => {
    const patch = [
      "@@ -1,3 +1,4 @@",
      " line one",
      "-line two",
      "+line two changed",
      "+line two point five",
      " line three",
    ].join("\n")

    const diff = parsePatchFile({ file: "src/example.ts", patch })

    expect(diff.path).toBe("src/example.ts")
    expect(diff.status).toBe("modified")
    expect(diff.additions).toBe(2)
    expect(diff.deletions).toBe(1)
    expect(diff.lines).toEqual([
      { type: "hunk", content: "@@ -1,3 +1,4 @@" },
      { type: "context", oldNumber: 1, newNumber: 1, content: "line one" },
      { type: "remove", oldNumber: 2, content: "line two" },
      { type: "add", newNumber: 2, content: "line two changed" },
      { type: "add", newNumber: 3, content: "line two point five" },
      { type: "context", oldNumber: 3, newNumber: 4, content: "line three" },
    ])
  })

  it("tracks old and new line numbers across multiple hunks", () => {
    const patch = [
      "@@ -1,2 +1,2 @@",
      " alpha",
      "-beta",
      "+beta changed",
      "@@ -10,3 +10,4 @@",
      " delta",
      "+epsilon",
      " zeta",
      " eta",
    ].join("\n")

    const diff = parsePatchFile({ file: "src/multi.ts", patch })

    expect(diff.lines).toEqual([
      { type: "hunk", content: "@@ -1,2 +1,2 @@" },
      { type: "context", oldNumber: 1, newNumber: 1, content: "alpha" },
      { type: "remove", oldNumber: 2, content: "beta" },
      { type: "add", newNumber: 2, content: "beta changed" },
      { type: "hunk", content: "@@ -10,3 +10,4 @@" },
      { type: "context", oldNumber: 10, newNumber: 10, content: "delta" },
      { type: "add", newNumber: 11, content: "epsilon" },
      { type: "context", oldNumber: 11, newNumber: 12, content: "zeta" },
      { type: "context", oldNumber: 12, newNumber: 13, content: "eta" },
    ])
    expect(diff.additions).toBe(2)
    expect(diff.deletions).toBe(1)
  })

  it("preserves blank context lines", () => {
    const patch = ["@@ -1,3 +1,3 @@", " first", " ", "-third", "+third"].join("\n")

    const diff = parsePatchFile({ file: "src/blank.ts", patch })

    expect(diff.lines[2]).toEqual({
      type: "context",
      oldNumber: 2,
      newNumber: 2,
      content: "",
    })
    expect(diff.lines[3]).toEqual({ type: "remove", oldNumber: 3, content: "third" })
    expect(diff.lines[4]).toEqual({ type: "add", newNumber: 3, content: "third" })
  })

  it("parses an added file and infers the added status", () => {
    const patch = "@@ -0,0 +1,2 @@\n+hello\n+world\n"

    const diff = parsePatchFile({ file: "new.txt", patch })

    expect(diff.status).toBe("added")
    expect(diff.additions).toBe(2)
    expect(diff.deletions).toBe(0)
    expect(diff.lines).toEqual([
      { type: "hunk", content: "@@ -0,0 +1,2 @@" },
      { type: "add", newNumber: 1, content: "hello" },
      { type: "add", newNumber: 2, content: "world" },
    ])
  })

  it("parses a deleted file, including one without a trailing newline", () => {
    const patch = "@@ -1,2 +0,0 @@\n-hello\n-world"

    const diff = parsePatchFile({ file: "gone.txt", patch })

    expect(diff.status).toBe("deleted")
    expect(diff.additions).toBe(0)
    expect(diff.deletions).toBe(2)
    expect(diff.lines).toEqual([
      { type: "hunk", content: "@@ -1,2 +0,0 @@" },
      { type: "remove", oldNumber: 1, content: "hello" },
      { type: "remove", oldNumber: 2, content: "world" },
    ])
  })

  it("does not throw on malformed lines and skips no-newline markers", () => {
    const patch = [
      "@@ -1,2 +1,2 @@",
      " context",
      "-removed",
      "+added",
      "not a real diff line",
      "\\ No newline at end of file",
    ].join("\n")

    const diff = parsePatchFile({ file: "src/malformed.ts", patch })

    expect(diff.status).toBe("modified")
    expect(diff.additions).toBe(1)
    expect(diff.deletions).toBe(1)
    expect(diff.lines).toEqual([
      { type: "hunk", content: "@@ -1,2 +1,2 @@" },
      { type: "context", oldNumber: 1, newNumber: 1, content: "context" },
      { type: "remove", oldNumber: 2, content: "removed" },
      { type: "add", newNumber: 2, content: "added" },
      { type: "context", oldNumber: 3, newNumber: 3, content: "not a real diff line" },
    ])
  })

  it("returns empty lines for an empty patch and keeps provided stats", () => {
    const empty = parsePatchFile({ file: "empty.txt", patch: "" })

    expect(empty).toEqual({
      path: "empty.txt",
      status: "modified",
      additions: 0,
      deletions: 0,
      lines: [],
    })

    const headersOnly = parsePatchFile({
      file: "stats.txt",
      patch: "diff --git a/stats.txt b/stats.txt\nindex 1111111..2222222 100644",
      additions: 3,
      deletions: 1,
    })

    expect(headersOnly.lines).toEqual([])
    expect(headersOnly.additions).toBe(3)
    expect(headersOnly.deletions).toBe(1)
    expect(headersOnly.status).toBe("modified")
  })

  it("honors explicit status and stats and defaults missing hunk counts to one", () => {
    const diff = parsePatchFile({
      file: "src/override.ts",
      patch: "@@ -1 +1 @@\n-old\n+new",
      status: "added",
      additions: 7,
      deletions: 2,
    })

    expect(diff.status).toBe("added")
    expect(diff.additions).toBe(7)
    expect(diff.deletions).toBe(2)
    expect(diff.lines).toEqual([
      { type: "hunk", content: "@@ -1 +1 @@" },
      { type: "remove", oldNumber: 1, content: "old" },
      { type: "add", newNumber: 1, content: "new" },
    ])
  })
})

describe("parsePatchFiles", () => {
  it("parses a list of patches independently", () => {
    const diffs = parsePatchFiles([
      { file: "a.txt", patch: "@@ -1 +1 @@\n-old\n+new" },
      {
        file: "b.txt",
        patch: "@@ -0,0 +1 @@\n+hello",
        status: "added",
        additions: 1,
        deletions: 0,
      },
    ])

    expect(diffs.map((diff) => diff.path)).toEqual(["a.txt", "b.txt"])
    expect(diffs[0]?.status).toBe("modified")
    expect(diffs[1]?.status).toBe("added")
    expect(diffs[1]?.lines).toEqual([
      { type: "hunk", content: "@@ -0,0 +1 @@" },
      { type: "add", newNumber: 1, content: "hello" },
    ])
  })
})
