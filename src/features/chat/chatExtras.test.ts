import { describe, expect, it } from "vitest"
import type { EngineContextBucket, EngineInboxItem } from "../../lib/engine/extras"
import {
  attachmentFromPath,
  contextLevel,
  contextPercent,
  fileUriFromPath,
  fileNameFromPath,
  fileNameFromUri,
  formatTokenCount,
  inboxDeliveryLabel,
  inboxItemText,
  mergeAttachments,
  sortContextBuckets,
  toggleDelivery,
} from "./chatExtras"

describe("fileUriFromPath", () => {
  it("converts Windows drive paths and encodes spaces", () => {
    expect(fileUriFromPath("C:\\a b\\c.txt")).toBe("file:///C:/a%20b/c.txt")
    expect(fileUriFromPath("c:\\Users\\Ada\\notes#1.md")).toBe(
      "file:///c:/Users/Ada/notes%231.md",
    )
    expect(fileUriFromPath("C:\\")).toBe("file:///C:/")
  })

  it("handles extended-length Windows prefixes", () => {
    expect(fileUriFromPath("\\\\?\\C:\\a b\\c.txt")).toBe("file:///C:/a%20b/c.txt")
    expect(fileUriFromPath("\\\\?\\UNC\\server\\share\\a b.txt")).toBe(
      "file://server/share/a%20b.txt",
    )
  })

  it("converts UNC paths", () => {
    expect(fileUriFromPath("\\\\server\\share\\folder\\a b.txt")).toBe(
      "file://server/share/folder/a%20b.txt",
    )
  })

  it("converts POSIX absolute paths", () => {
    expect(fileUriFromPath("/home/ada/a b/c.txt")).toBe(
      "file:///home/ada/a%20b/c.txt",
    )
    expect(fileUriFromPath("/")).toBe("file:///")
  })

  it("encodes URI-significant characters and rejects empty paths", () => {
    expect(fileUriFromPath("/tmp/100% done?.txt")).toBe(
      "file:///tmp/100%25%20done%3F.txt",
    )
    expect(() => fileUriFromPath("   ")).toThrow()
  })
})

describe("attachment helpers", () => {
  it("derives display names from paths and URIs", () => {
    expect(fileNameFromPath("C:\\a b\\c.txt")).toBe("c.txt")
    expect(fileNameFromPath("/home/ada/report.pdf")).toBe("report.pdf")
    expect(fileNameFromUri("file:///C:/a%20b/c.txt")).toBe("c.txt")
  })

  it("builds an attachment and de-duplicates by URI", () => {
    const first = attachmentFromPath("C:\\a b\\c.txt")
    expect(first).toEqual({
      path: "C:\\a b\\c.txt",
      uri: "file:///C:/a%20b/c.txt",
      name: "c.txt",
    })
    const duplicate = attachmentFromPath("C:\\a b\\c.txt")
    const other = attachmentFromPath("/tmp/other.txt")
    expect(mergeAttachments([first], [duplicate, other])).toEqual([first, other])
  })
})

describe("context formatting", () => {
  it("formats token counts compactly", () => {
    expect(formatTokenCount(0)).toBe("0")
    expect(formatTokenCount(999)).toBe("999")
    expect(formatTokenCount(1000)).toBe("1k")
    expect(formatTokenCount(1250)).toBe("1.3k")
    expect(formatTokenCount(15300)).toBe("15.3k")
    expect(formatTokenCount(150000)).toBe("150k")
    expect(formatTokenCount(1_500_000)).toBe("1.5M")
    expect(formatTokenCount(Number.NaN)).toBe("0")
  })

  it("computes context percentages only with a positive limit", () => {
    expect(contextPercent(1200, 4000)).toBe(30)
    expect(contextPercent(2500, 2000)).toBe(125)
    expect(contextPercent(0, 4000)).toBe(0)
    expect(contextPercent(1200, 0)).toBeNull()
    expect(contextPercent(1200, Number.NaN)).toBeNull()
  })

  it("warns near the compaction trigger and at high percentages", () => {
    expect(contextLevel(600, { limit: 1000, compactionTrigger: 800 })).toBe("normal")
    expect(contextLevel(700, { limit: 1000, compactionTrigger: 800 })).toBe("warning")
    expect(contextLevel(800, { limit: 1000, compactionTrigger: 800 })).toBe("danger")
    expect(contextLevel(760, { limit: 1000 })).toBe("warning")
    expect(contextLevel(900, { limit: 1000 })).toBe("danger")
    expect(contextLevel(100, { limit: 0 })).toBe("normal")
  })

  it("sorts context buckets descending and drops empty buckets", () => {
    const buckets: EngineContextBucket[] = [
      { id: "system", tokens: 300, count: 1, items: [] },
      { id: "empty", tokens: 0, count: 0, items: [] },
      { id: "messages", tokens: 1200, count: 4, items: [] },
      { id: "tools", tokens: 500, count: 2, items: [] },
    ]
    expect(sortContextBuckets(buckets).map((bucket) => bucket.id)).toEqual([
      "messages",
      "tools",
      "system",
    ])
    expect(sortContextBuckets(undefined)).toEqual([])
  })
})

describe("inbox helpers", () => {
  function item(patch: Partial<EngineInboxItem>): EngineInboxItem {
    return {
      id: "inbox-1",
      sessionID: "session-1",
      type: "prompt",
      delivery: "steer",
      payload: { text: "Do the thing" },
      ...patch,
    }
  }

  it("toggles delivery between steer and queue", () => {
    expect(toggleDelivery("steer")).toBe("queue")
    expect(toggleDelivery("queue")).toBe("steer")
    expect(toggleDelivery("custom")).toBe("steer")
    expect(toggleDelivery(undefined)).toBe("steer")
  })

  it("labels delivery modes", () => {
    expect(inboxDeliveryLabel("steer")).toBe("Steer")
    expect(inboxDeliveryLabel("queue")).toBe("Queue")
    expect(inboxDeliveryLabel("other")).toBe("Steer")
  })

  it("picks a readable label for inbox items", () => {
    expect(inboxItemText(item({ payload: { text: "  hello  " } }))).toBe("hello")
    expect(inboxItemText(item({ payload: { description: "Summarize" } }))).toBe(
      "Summarize",
    )
    expect(inboxItemText(item({ type: "command", payload: {} }))).toBe("command")
    expect(inboxItemText(item({ type: "", payload: {} }))).toBe("Queued message")
  })
})
