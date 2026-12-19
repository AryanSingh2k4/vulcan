import { describe, expect, it } from "vitest"
import type { Task, TaskStatus, Workspace } from "../../lib/data/types"
import {
  compactTimeAgo,
  filterSidebarTasks,
  groupTasksByWorkspace,
  needsAttentionStatus,
} from "./sidebarHelpers"

function task(id: string, patch: Partial<Task> = {}): Task {
  return {
    id,
    workspaceId: "ws-1",
    title: `Task ${id}`,
    goal: "",
    status: "idle",
    agent: "build",
    model: "model-a",
    progress: 0,
    elapsed: "",
    cost: 0,
    tokens: 0,
    updatedAt: "2026-01-01T00:00:00.000Z",
    ...patch,
  }
}

function workspace(id: string, patch: Partial<Workspace> = {}): Workspace {
  return {
    id,
    name: `Workspace ${id}`,
    path: `C:\\work\\${id}`,
    branch: "main",
    dirty: false,
    ...patch,
  }
}

describe("needsAttentionStatus", () => {
  it("matches only approval and input statuses", () => {
    expect(needsAttentionStatus("needs_approval")).toBe(true)
    expect(needsAttentionStatus("needs_input")).toBe(true)
    const others: TaskStatus[] = [
      "idle",
      "running",
      "ready_for_review",
      "done",
      "failed",
      "paused",
    ]
    for (const status of others) expect(needsAttentionStatus(status)).toBe(false)
  })
})

describe("compactTimeAgo", () => {
  const now = Date.UTC(2026, 0, 21, 0, 0, 0)

  it("formats seconds, minutes, hours and days compactly", () => {
    expect(compactTimeAgo("2026-01-21T00:00:00.000Z", now)).toBe("now")
    expect(compactTimeAgo("2026-01-20T23:59:30.000Z", now)).toBe("now")
    expect(compactTimeAgo("2026-01-20T23:45:00.000Z", now)).toBe("15m")
    expect(compactTimeAgo("2026-01-20T21:00:00.000Z", now)).toBe("3h")
    expect(compactTimeAgo("2026-01-01T00:00:00.000Z", now)).toBe("20d")
  })

  it("returns an empty label for unparseable timestamps", () => {
    expect(compactTimeAgo("not-a-date", now)).toBe("")
  })
})

describe("filterSidebarTasks", () => {
  const tasks = [
    task("a", { title: "Fix login", status: "running", agent: "build", model: "m1" }),
    task("b", { title: "Review PR", status: "needs_input", agent: "review", model: "m2" }),
    task("c", { title: "Deploy", status: "needs_approval", agent: "ops", model: "m3" }),
  ]

  it("returns everything without a query or attention filter", () => {
    expect(filterSidebarTasks(tasks, { query: "  ", attentionOnly: false })).toEqual(tasks)
  })

  it("filters by title, agent and model case-insensitively", () => {
    expect(filterSidebarTasks(tasks, { query: "LOGIN", attentionOnly: false }).map((t) => t.id)).toEqual(["a"])
    expect(filterSidebarTasks(tasks, { query: "review", attentionOnly: false }).map((t) => t.id)).toEqual(["b"])
    expect(filterSidebarTasks(tasks, { query: "m3", attentionOnly: false }).map((t) => t.id)).toEqual(["c"])
  })

  it("filters by attention status", () => {
    expect(
      filterSidebarTasks(tasks, { query: "", attentionOnly: true }).map((t) => t.id),
    ).toEqual(["b", "c"])
    expect(
      filterSidebarTasks(tasks, { query: "deploy", attentionOnly: true }).map((t) => t.id),
    ).toEqual(["c"])
  })
})

describe("groupTasksByWorkspace", () => {
  it("keeps workspace order and only includes workspaces with visible tasks", () => {
    const workspaces = [workspace("ws-1"), workspace("ws-2")]
    const tasks = [
      task("a", { workspaceId: "ws-2" }),
      task("b", { workspaceId: "ws-1" }),
      task("c", { workspaceId: "ws-2" }),
    ]
    const grouped = groupTasksByWorkspace(tasks, workspaces)
    expect(grouped.map((group) => group.workspace.id)).toEqual(["ws-1", "ws-2"])
    expect(grouped[1].tasks.map((item) => item.id)).toEqual(["a", "c"])
  })

  it("builds a fallback group from task directory for unknown workspaces", () => {
    const tasks = [
      task("a", { workspaceId: "live:C:\\repo\\app", directory: "C:\\repo\\app", worktree: true }),
      task("b", { workspaceId: "live:C:\\repo\\app", directory: "C:\\repo\\app" }),
    ]
    const grouped = groupTasksByWorkspace(tasks, [])
    expect(grouped).toHaveLength(1)
    expect(grouped[0].workspace).toMatchObject({
      id: "live:C:\\repo\\app",
      name: "app",
      path: "C:\\repo\\app",
      worktree: true,
    })
    expect(grouped[0].tasks.map((item) => item.id)).toEqual(["a", "b"])
  })
})
