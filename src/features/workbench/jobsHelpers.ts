import type { Task } from "../../lib/data/types"
import type { EngineJob } from "../../lib/engine/extras"

export type KnownJobStatus = "running" | "completed" | "error" | "cancelled"
export type JobStatusFilter = "all" | KnownJobStatus
export type JobTone = "info" | "success" | "danger" | "neutral"

export const JOB_STATUS_FILTER_OPTIONS: ReadonlyArray<{
  value: JobStatusFilter
  label: string
}> = [
  { value: "all", label: "All statuses" },
  { value: "running", label: "Running" },
  { value: "completed", label: "Completed" },
  { value: "error", label: "Error" },
  { value: "cancelled", label: "Cancelled" },
]

const JOB_STATUS_LABELS: Record<KnownJobStatus, string> = {
  running: "Running",
  completed: "Completed",
  error: "Error",
  cancelled: "Cancelled",
}

const KNOWN_JOB_STATUSES: readonly KnownJobStatus[] = [
  "running",
  "completed",
  "error",
  "cancelled",
]

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
]

function isKnownJobStatus(status: string): status is KnownJobStatus {
  return (KNOWN_JOB_STATUSES as readonly string[]).includes(status)
}

const KIND_LABELS: Record<string, string> = {
  shell: "Shell",
  subagent: "Subagent",
  image: "Image",
  video: "Video",
  codemode: "Code mode",
}

export function jobKindLabel(kind: string): string {
  const key = kind.trim().toLowerCase()
  if (!key) return "Job"
  const known = KIND_LABELS[key]
  if (known) return known
  return `${key.charAt(0).toUpperCase()}${key.slice(1)}`
}

export function jobStatusLabel(status: string): string {
  const key = status.trim().toLowerCase()
  if (isKnownJobStatus(key)) return JOB_STATUS_LABELS[key]
  if (!key) return "Unknown"
  return `${key.charAt(0).toUpperCase()}${key.slice(1)}`
}

export function jobStatusTone(status: string): JobTone {
  switch (status.trim().toLowerCase()) {
    case "running":
      return "info"
    case "completed":
      return "success"
    case "error":
      return "danger"
    default:
      return "neutral"
  }
}

/** Compact, locale-independent duration such as `420ms`, `12.3s`, `2m 05s` or `1h 05m`. */
export function formatDuration(ms: number): string {
  const safe = Number.isFinite(ms) && ms > 0 ? ms : 0
  if (safe < 1000) return `${Math.round(safe)}ms`
  const totalSeconds = safe / 1000
  if (totalSeconds < 60) {
    return `${(Math.floor(totalSeconds * 10) / 10).toFixed(1)}s`
  }
  const wholeSeconds = Math.floor(totalSeconds)
  const minutes = Math.floor(wholeSeconds / 60)
  const seconds = wholeSeconds % 60
  if (minutes < 60) return `${minutes}m ${String(seconds).padStart(2, "0")}s`
  const hours = Math.floor(minutes / 60)
  return `${hours}h ${String(minutes % 60).padStart(2, "0")}m`
}

/**
 * Elapsed time for a job. Running jobs grow against `now`; finished jobs use
 * their completion timestamp and fall back to zero when it is missing.
 */
export function jobDurationMs(
  job: Pick<EngineJob, "time" | "status">,
  now: number = Date.now(),
): number {
  const started = job.time?.started
  if (typeof started !== "number" || !Number.isFinite(started)) return 0
  const completed = job.time?.completed
  if (typeof completed === "number" && Number.isFinite(completed)) {
    return Math.max(0, completed - started)
  }
  if (job.status === "running" && Number.isFinite(now)) {
    return Math.max(0, now - started)
  }
  return 0
}

/** Start time as `HH:MM` today, `Mon D HH:MM` this year, or with the year otherwise. */
export function formatJobStarted(started: number, now: Date = new Date()): string {
  if (typeof started !== "number" || !Number.isFinite(started)) return ""
  const date = new Date(started)
  if (Number.isNaN(date.getTime())) return ""
  const hours = String(date.getHours()).padStart(2, "0")
  const minutes = String(date.getMinutes()).padStart(2, "0")
  const time = `${hours}:${minutes}`
  const sameDay =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate()
  if (sameDay) return time
  const day = `${MONTHS[date.getMonth()]} ${date.getDate()}`
  if (date.getFullYear() === now.getFullYear()) return `${day} ${time}`
  return `${day}, ${date.getFullYear()} ${time}`
}

export function shortId(value: string, max = 8): string {
  const trimmed = String(value ?? "").trim()
  if (trimmed.length <= max) return trimmed
  return `${trimmed.slice(0, max)}…`
}

type JobTitleInput = Pick<
  EngineJob,
  "id" | "kind" | "title" | "command" | "description" | "path"
>

export function jobTitle(job: JobTitleInput): string {
  for (const candidate of [job.title, job.command, job.description, job.path]) {
    if (typeof candidate === "string" && candidate.trim()) return candidate.trim()
  }
  const kind = jobKindLabel(job.kind)
  const short = shortId(job.id)
  return short ? `${kind} ${short}` : kind
}

export function sortJobsNewestFirst(jobs: readonly EngineJob[]): EngineJob[] {
  return [...jobs].sort((left, right) => {
    const leftStarted = typeof left.time?.started === "number" ? left.time.started : 0
    const rightStarted = typeof right.time?.started === "number" ? right.time.started : 0
    if (rightStarted !== leftStarted) return rightStarted - leftStarted
    return String(left.id).localeCompare(String(right.id))
  })
}

export interface JobStatusGroup {
  status: KnownJobStatus | "other"
  jobs: EngineJob[]
}

/** Group jobs by engine status (newest first inside each non-empty group). */
export function groupJobsByStatus(jobs: readonly EngineJob[]): JobStatusGroup[] {
  const groups = new Map<JobStatusGroup["status"], EngineJob[]>()
  for (const job of sortJobsNewestFirst(jobs)) {
    const status: JobStatusGroup["status"] = isKnownJobStatus(job.status)
      ? job.status
      : "other"
    const bucket = groups.get(status)
    if (bucket) bucket.push(job)
    else groups.set(status, [job])
  }
  const order: Array<JobStatusGroup["status"]> = [
    "running",
    "completed",
    "error",
    "cancelled",
    "other",
  ]
  return order.flatMap((status) => {
    const bucket = groups.get(status)
    return bucket ? [{ status, jobs: bucket }] : []
  })
}

export interface JobCounts {
  total: number
  running: number
  completed: number
  error: number
  cancelled: number
}

export function jobCounts(jobs: readonly EngineJob[]): JobCounts {
  const counts: JobCounts = {
    total: jobs.length,
    running: 0,
    completed: 0,
    error: 0,
    cancelled: 0,
  }
  for (const job of jobs) {
    if (isKnownJobStatus(job.status)) counts[job.status] += 1
  }
  return counts
}

export function findTaskForSession(
  sessionID: string,
  tasks: readonly Task[],
): Task | undefined {
  if (!sessionID) return undefined
  return tasks.find((task) => task.id === sessionID || task.sessionId === sessionID)
}

export function jobSessionLabel(
  job: Pick<EngineJob, "sessionID">,
  tasks: readonly Task[],
): string {
  const task = findTaskForSession(job.sessionID, tasks)
  const title = task?.title?.trim()
  if (title) return title
  if (!job.sessionID) return "No session"
  return `Session ${shortId(job.sessionID)}`
}

/** Directory used for shell output/remove calls: the owning task's folder, else workspace. */
export function jobDirectory(
  job: Pick<EngineJob, "sessionID">,
  tasks: readonly Task[],
  workspacePath: string,
): string | undefined {
  const task = findTaskForSession(job.sessionID, tasks)
  const taskDirectory = task?.directory?.trim()
  if (taskDirectory) return taskDirectory
  const workspace = workspacePath.trim()
  return workspace || undefined
}
