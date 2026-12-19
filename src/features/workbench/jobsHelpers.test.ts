import { describe, expect, it } from "vitest"
import type { Task } from "../../lib/data/types"
import type { EngineJob } from "../../lib/engine/extras"
import {
  findTaskForSession,
  formatDuration,
  formatJobStarted,
  groupJobsByStatus,
  jobCounts,
  jobDirectory,
  jobDurationMs,
  jobKindLabel,
  jobSessionLabel,
  jobStatusLabel,
  jobStatusTone,
  jobTitle,
  shortId,
  sortJobsNewestFirst,
} from "./jobsHelpers"

function job(overrides: Partial<EngineJob> = {}): EngineJob {
  return {
    kind: "shell",
    id: "job-1",
    sessionID: "ses_alpha",
    status: "running",
    time: { started: 1_000 },
    ...overrides,
  }
}

function task(overrides: Partial<Task> = {}): Task {
  return {
    id: "ses_alpha",
    workspaceId: "ws",
    title: "Task Alpha",
    goal: "Goal",
    status: "running",
    agent: "build",
    model: "model",
    progress: 0,
    elapsed: "",
    cost: 0,
    tokens: 0,
    updatedAt: "2026-01-01T00:00:00.000Z",
    sessionId: "ses_alpha",
    directory: "C:/work/alpha",
    ...overrides,
  }
}

describe("formatDuration", () => {
  it("formats sub-second, second, minute and hour durations", () => {
    expect(formatDuration(0)).toBe("0ms")
    expect(formatDuration(-50)).toBe("0ms")
    expect(formatDuration(Number.NaN)).toBe("0ms")
    expect(formatDuration(420)).toBe("420ms")
    expect(formatDuration(1000)).toBe("1.0s")
    expect(formatDuration(12_345)).toBe("12.3s")
    expect(formatDuration(59_940)).toBe("59.9s")
    expect(formatDuration(60_000)).toBe("1m 00s")
    expect(formatDuration(125_000)).toBe("2m 05s")
    expect(formatDuration(3_600_000)).toBe("1h 00m")
    expect(formatDuration(3_900_000)).toBe("1h 05m")
  })
})

describe("jobDurationMs", () => {
  it("uses the completion time for finished jobs", () => {
    expect(
      jobDurationMs(
        job({ status: "completed", time: { started: 1_000, completed: 4_500 } }),
        99_999,
      ),
    ).toBe(3_500)
  })

  it("grows running jobs against now", () => {
    expect(jobDurationMs(job({ status: "running", time: { started: 1_000 } }), 6_250)).toBe(
      5_250,
    )
  })

  it("returns zero when finished without a completion time or start is missing", () => {
    expect(jobDurationMs(job({ status: "completed", time: { started: 1_000 } }), 6_250)).toBe(0)
    expect(
      jobDurationMs(job({ status: "running", time: { started: Number.NaN } }), 6_250),
    ).toBe(0)
  })
})

describe("formatJobStarted", () => {
  const now = new Date(2026, 4, 10, 16, 30)

  it("shows only the time for jobs started today", () => {
    expect(formatJobStarted(new Date(2026, 4, 10, 14, 5).getTime(), now)).toBe("14:05")
  })

  it("shows month and day for jobs started earlier this year", () => {
    expect(formatJobStarted(new Date(2026, 2, 3, 9, 7).getTime(), now)).toBe("Mar 3 09:07")
  })

  it("includes the year for older jobs and handles invalid input", () => {
    expect(formatJobStarted(new Date(2025, 11, 31, 23, 59).getTime(), now)).toBe(
      "Dec 31, 2025 23:59",
    )
    expect(formatJobStarted(Number.NaN, now)).toBe("")
  })
})

describe("jobTitle", () => {
  it("prefers title, then command, description and path", () => {
    expect(
      jobTitle(job({ title: "  Build app  ", command: "npm run build" })),
    ).toBe("Build app")
    expect(jobTitle(job({ command: "npm test" }))).toBe("npm test")
    expect(jobTitle(job({ description: "Research API" }))).toBe("Research API")
    expect(jobTitle(job({ path: "/tmp/out.png" }))).toBe("/tmp/out.png")
  })

  it("falls back to kind label plus short id", () => {
    expect(jobTitle(job({ kind: "shell", id: "abcdefghijkl" }))).toBe("Shell abcdefgh…")
    expect(jobTitle(job({ kind: "codemode", id: "short" }))).toBe("Code mode short")
    expect(jobTitle(job({ kind: "unknown-kind", id: "1234567890" }))).toBe(
      "Unknown-kind 12345678…",
    )
    expect(jobTitle(job({ kind: "shell", id: "" }))).toBe("Shell")
  })
})

describe("jobKindLabel", () => {
  it("maps engine kinds to readable labels", () => {
    expect(jobKindLabel("shell")).toBe("Shell")
    expect(jobKindLabel("subagent")).toBe("Subagent")
    expect(jobKindLabel("image")).toBe("Image")
    expect(jobKindLabel("video")).toBe("Video")
    expect(jobKindLabel("codemode")).toBe("Code mode")
    expect(jobKindLabel("  ")).toBe("Job")
  })
})

describe("status labels and tones", () => {
  it("maps engine statuses to tones", () => {
    expect(jobStatusTone("running")).toBe("info")
    expect(jobStatusTone("completed")).toBe("success")
    expect(jobStatusTone("error")).toBe("danger")
    expect(jobStatusTone("cancelled")).toBe("neutral")
    expect(jobStatusTone("mystery")).toBe("neutral")
  })

  it("maps engine statuses to readable labels", () => {
    expect(jobStatusLabel("running")).toBe("Running")
    expect(jobStatusLabel("completed")).toBe("Completed")
    expect(jobStatusLabel("error")).toBe("Error")
    expect(jobStatusLabel("cancelled")).toBe("Cancelled")
    expect(jobStatusLabel("queued")).toBe("Queued")
    expect(jobStatusLabel("")).toBe("Unknown")
  })
})

describe("sortJobsNewestFirst and grouping", () => {
  const older = job({ id: "a", status: "completed", time: { started: 100 } })
  const newest = job({ id: "b", status: "error", time: { started: 300 } })
  const middle = job({ id: "c", status: "running", time: { started: 200 } })
  const tieA = job({ id: "a-tie", status: "cancelled", time: { started: 200 } })

  it("sorts newest first without mutating input and breaks ties by id", () => {
    const input = [older, middle, newest, tieA]
    const sorted = sortJobsNewestFirst(input)
    expect(sorted.map((entry) => entry.id)).toEqual(["b", "a-tie", "c", "a"])
    expect(input.map((entry) => entry.id)).toEqual(["a", "c", "b", "a-tie"])
  })

  it("groups non-empty status buckets in a stable order with newest first", () => {
    const unknown = job({ id: "u", status: "weird", time: { started: 250 } })
    const groups = groupJobsByStatus([older, middle, newest, tieA, unknown])
    expect(groups.map((group) => group.status)).toEqual([
      "running",
      "completed",
      "error",
      "cancelled",
      "other",
    ])
    expect(groups.find((group) => group.status === "other")?.jobs.map((entry) => entry.id)).toEqual(
      ["u"],
    )
    expect(groupJobsByStatus([])).toEqual([])
  })

  it("counts jobs by status", () => {
    const unknown = job({ id: "u", status: "weird" })
    expect(jobCounts([older, middle, newest, tieA, unknown])).toEqual({
      total: 5,
      running: 1,
      completed: 1,
      error: 1,
      cancelled: 1,
    })
  })
})

describe("session/task helpers", () => {
  it("shortens ids and leaves short ids untouched", () => {
    expect(shortId("ses_1234567890")).toBe("ses_1234…")
    expect(shortId("short")).toBe("short")
    expect(shortId("  padded  ")).toBe("padded")
  })

  it("finds a task by id or sessionId", () => {
    const tasks = [
      task({ id: "t1", sessionId: "ses_1", title: "One" }),
      task({ id: "t2", sessionId: "ses_2", title: "Two" }),
    ]
    expect(findTaskForSession("ses_2", tasks)?.title).toBe("Two")
    expect(findTaskForSession("t1", tasks)?.title).toBe("One")
    expect(findTaskForSession("missing", tasks)).toBeUndefined()
  })

  it("labels jobs with the task title or short session id", () => {
    const tasks = [task({ id: "ses_alpha", title: "Task Alpha" })]
    expect(jobSessionLabel(job({ sessionID: "ses_alpha" }), tasks)).toBe("Task Alpha")
    expect(jobSessionLabel(job({ sessionID: "ses_unknown_session" }), tasks)).toBe(
      "Session ses_unkn…",
    )
    expect(jobSessionLabel(job({ sessionID: "" }), tasks)).toBe("No session")
  })

  it("resolves the shell directory from the owning task or workspace", () => {
    const tasks = [task({ id: "ses_alpha", directory: "C:/work/alpha" })]
    expect(jobDirectory(job({ sessionID: "ses_alpha" }), tasks, "C:/workspace")).toBe(
      "C:/work/alpha",
    )
    expect(jobDirectory(job({ sessionID: "unknown" }), tasks, "C:/workspace")).toBe(
      "C:/workspace",
    )
    expect(jobDirectory(job({ sessionID: "unknown" }), tasks, "  ")).toBeUndefined()
  })
})
