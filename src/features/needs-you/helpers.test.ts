import { describe, expect, it } from "vitest"
import type { Approval, Message, Need } from "../../lib/data/types"
import { findPendingApproval, safeExternalUrl } from "./helpers"

function approval(overrides: Partial<Approval>): Approval {
  return {
    id: "approval-1",
    title: "Allow bash",
    target: "rm -rf dist",
    risk: "medium",
    status: "pending",
    ...overrides,
  }
}

function messageWithApproval(id: string, approvalValue: Approval): Message {
  return {
    id,
    role: "assistant",
    content: "",
    createdAt: "2026-01-01T00:00:00.000Z",
    approval: approvalValue,
  }
}

function need(overrides: Partial<Need> = {}): Need {
  return {
    id: "need-1",
    taskId: "task-1",
    kind: "approval",
    title: "Allow bash",
    detail: "rm -rf dist",
    createdAt: "2026-01-01T00:00:00.000Z",
    urgency: "high",
    ...overrides,
  }
}

describe("findPendingApproval", () => {
  it("prefers the approval on the message referenced by the need", () => {
    const first = approval({ id: "approval-1", target: "ls" })
    const second = approval({ id: "approval-2", target: "rm -rf dist" })
    const messages = [
      messageWithApproval("m1", first),
      messageWithApproval("m2", second),
    ]
    const resolved = findPendingApproval(
      messages,
      need({ messageId: "m2", title: "Allow bash" }),
    )
    expect(resolved?.id).toBe("approval-2")
  })

  it("returns undefined when the referenced approval was already handled", () => {
    const handled = approval({ id: "approval-1", status: "allowed" })
    const other = approval({ id: "approval-2", target: "other" })
    const messages = [
      messageWithApproval("m1", handled),
      messageWithApproval("m2", other),
    ]
    expect(
      findPendingApproval(messages, need({ messageId: "m1" })),
    ).toBeUndefined()
  })

  it("falls back to matching pending approvals by target or title", () => {
    const first = approval({ id: "approval-1", target: "ls", title: "Allow bash" })
    const second = approval({ id: "approval-2", target: "git push", title: "Allow bash" })
    const messages = [
      messageWithApproval("m1", first),
      messageWithApproval("m2", second),
    ]
    expect(
      findPendingApproval(messages, need({ title: "Allow git push" }))?.id,
    ).toBe("approval-2")
  })

  it("returns undefined when there are no pending approvals", () => {
    expect(findPendingApproval(undefined, need())).toBeUndefined()
    expect(findPendingApproval([], need())).toBeUndefined()
  })
})

describe("safeExternalUrl", () => {
  it("accepts http, https, and mailto urls", () => {
    expect(safeExternalUrl(" https://example.com/docs ")).toBe(
      "https://example.com/docs",
    )
    expect(safeExternalUrl("http://localhost:3000")).toBe("http://localhost:3000")
    expect(safeExternalUrl("mailto:ada@example.com")).toBe("mailto:ada@example.com")
  })

  it("rejects missing, malformed, and script urls", () => {
    expect(safeExternalUrl(undefined)).toBeNull()
    expect(safeExternalUrl("   ")).toBeNull()
    expect(safeExternalUrl("not a url")).toBeNull()
    expect(safeExternalUrl("javascript:alert(1)")).toBeNull()
  })
})
