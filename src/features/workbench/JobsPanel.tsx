import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react"
import {
  Activity,
  AlertTriangle,
  ChevronDown,
  LoaderCircle,
  RefreshCw,
  WifiOff,
  X,
  type LucideIcon,
} from "lucide-react"
import type { OpenCodeClient } from "@opencode/client"
import { Button } from "../../components/ui/button"
import { listJobs, type EngineJob } from "../../lib/engine/extras"
import { useEngineEvents } from "../../lib/engine/useEngineEvents"
import { getLiveClient, useVulcanStore } from "../../lib/store/useVulcanStore"
import { cn } from "../../lib/utils"
import { JobRow } from "./jobs/JobRow"
import {
  JOB_STATUS_FILTER_OPTIONS,
  jobCounts,
  jobStatusLabel,
  sortJobsNewestFirst,
  type JobStatusFilter,
} from "./jobsHelpers"

const JOB_EVENT_TYPES = [
  "experimental.job.updated",
  "session.execution.started",
  "session.execution.succeeded",
  "session.execution.failed",
  "session.idle",
] as const

const EVENT_REFRESH_DEBOUNCE_MS = 200

type JobScope = "task" | "all"

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

function PanelEmpty({
  icon: Icon,
  title,
  description,
  spin,
  children,
}: {
  icon: LucideIcon
  title: string
  description: string
  spin?: boolean
  children?: ReactNode
}) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-2 px-4 text-center">
      <span className="flex size-9 items-center justify-center rounded-xl border border-border bg-surface text-foreground-subtlest">
        <Icon
          aria-hidden="true"
          className={cn("size-4", spin && "animate-spin motion-reduce:animate-none")}
        />
      </span>
      <p className="text-ui-caption text-foreground-subtle">{title}</p>
      <p className="max-w-xs text-ui-xs leading-relaxed text-foreground-subtlest">
        {description}
      </p>
      {children ? <div className="mt-1 flex flex-wrap justify-center gap-1.5">{children}</div> : null}
    </div>
  )
}

export function JobsPanel() {
  const activeTaskId = useVulcanStore((state) => state.activeTaskId)
  const tasks = useVulcanStore((state) => state.tasks)
  const workspacePath = useVulcanStore((state) => state.workspacePath)
  const openTask = useVulcanStore((state) => state.openTask)
  const connected = useVulcanStore((state) => state.engine.connected)

  const activeTask = useMemo(
    () => tasks.find((task) => task.id === activeTaskId),
    [tasks, activeTaskId],
  )
  const activeSessionId = activeTask?.sessionId?.trim() ?? ""

  const [scope, setScope] = useState<JobScope>("task")
  const [statusFilter, setStatusFilter] = useState<JobStatusFilter>("all")
  const [jobs, setJobs] = useState<EngineJob[]>([])
  const [loading, setLoading] = useState(connected)
  const [error, setError] = useState<string | null>(null)
  const [now, setNow] = useState(() => Date.now())

  const requestRef = useRef(0)
  const eventTimerRef = useRef<number | null>(null)

  const client = getLiveClient() as OpenCodeClient | null
  const engineReady = connected && Boolean(client)

  const loadJobs = useCallback(
    async (options?: { clear?: boolean }) => {
      const request = ++requestRef.current
      if (options?.clear) {
        setError(null)
        setJobs([])
      }

      const liveClient = getLiveClient() as OpenCodeClient | null
      if (!connected || !liveClient) {
        if (request === requestRef.current) {
          setJobs([])
          setLoading(false)
        }
        return
      }
      if (scope === "task" && !activeSessionId) {
        if (request === requestRef.current) {
          setJobs([])
          setLoading(false)
        }
        return
      }

      setLoading(true)
      try {
        const filter: {
          sessionID?: string
          status?: "running" | "completed" | "error" | "cancelled"
        } = {}
        if (scope === "task") filter.sessionID = activeSessionId
        if (statusFilter !== "all") filter.status = statusFilter
        const list = await listJobs(liveClient, filter)
        if (request !== requestRef.current) return
        const nextJobs = Array.isArray(list) ? list : []
        if (nextJobs.some((job) => job.status === "running")) setNow(Date.now())
        setJobs(nextJobs)
        setError(null)
      } catch (cause) {
        if (request !== requestRef.current) return
        setError(`Could not load jobs: ${messageOf(cause)}`)
      } finally {
        if (request === requestRef.current) setLoading(false)
      }
    },
    [activeSessionId, connected, scope, statusFilter],
  )

  useEffect(() => {
    void loadJobs({ clear: true })
  }, [loadJobs])

  const refreshJobs = useCallback(async () => {
    await loadJobs()
  }, [loadJobs])

  const handleManualRefresh = useCallback(() => {
    if (!connected) return
    setError(null)
    void loadJobs()
  }, [connected, loadJobs])

  useEngineEvents(() => {
    if (!connected) return
    if (eventTimerRef.current !== null) window.clearTimeout(eventTimerRef.current)
    eventTimerRef.current = window.setTimeout(() => {
      eventTimerRef.current = null
      void loadJobs()
    }, EVENT_REFRESH_DEBOUNCE_MS)
  }, JOB_EVENT_TYPES)

  useEffect(() => {
    return () => {
      if (eventTimerRef.current !== null) {
        window.clearTimeout(eventTimerRef.current)
        eventTimerRef.current = null
      }
    }
  }, [loadJobs])

  const sortedJobs = useMemo(() => sortJobsNewestFirst(jobs), [jobs])
  const counts = useMemo(() => jobCounts(jobs), [jobs])
  const hasRunning = sortedJobs.some((job) => job.status === "running")

  useEffect(() => {
    if (!hasRunning) return
    const timer = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [hasRunning])

  const handleActionError = useCallback((message: string) => {
    setError(message)
  }, [])

  const scopeLabel = scope === "task" ? "this task" : "all tasks"
  const statusPhrase =
    statusFilter === "all" ? "" : `${jobStatusLabel(statusFilter).toLowerCase()} `
  const emptyDescription =
    statusFilter === "all"
      ? `The engine reports no background jobs for ${scopeLabel} yet.`
      : `The engine reports no ${statusPhrase}jobs for ${scopeLabel} yet.`

  return (
    <div className="flex h-full min-h-0 flex-col">
      <header className="shrink-0 border-b border-border px-4 py-3.5">
        <div className="flex items-center justify-between gap-3">
          <h2 className="flex min-w-0 items-center gap-1.5 text-ui-2xs font-medium uppercase tracking-wider text-foreground-subtlest">
            <Activity aria-hidden="true" className="size-3 shrink-0" />
            <span className="truncate">Background jobs</span>
          </h2>
          <div className="flex shrink-0 items-center gap-1.5">
            <span
              className="font-mono text-ui-xs tabular-nums text-foreground-subtle"
              title={`${counts.running} running of ${counts.total} reported jobs`}
            >
              {counts.running}/{counts.total}
            </span>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={!connected || loading}
              onClick={handleManualRefresh}
              aria-label="Refresh jobs"
              className="h-7 px-2 text-ui-sm text-foreground-subtle hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-border-focused"
            >
              <RefreshCw
                aria-hidden="true"
                className={cn(
                  "size-3.5",
                  loading && "animate-spin motion-reduce:animate-none",
                )}
              />
              Refresh
            </Button>
          </div>
        </div>

        <p className="mt-1 text-ui-xs text-foreground-subtlest">
          {counts.running === 0 ? "No jobs running" : `${counts.running} running`}
          {" · "}
          {counts.total} {counts.total === 1 ? "job" : "jobs"} in {scopeLabel}
          {statusFilter !== "all" ? ` · ${jobStatusLabel(statusFilter)} filter` : ""}
        </p>

        <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
          <div
            role="group"
            aria-label="Job scope"
            className="inline-flex h-7 items-center rounded-lg border border-border bg-surface p-0.5"
          >
            <button
              type="button"
              aria-pressed={scope === "task"}
              onClick={() => setScope("task")}
              className={cn(
                "h-6 rounded-md px-2 text-ui-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-border-focused",
                scope === "task"
                  ? "bg-selected text-foreground"
                  : "text-foreground-subtle hover:text-foreground",
              )}
            >
              This task
            </button>
            <button
              type="button"
              aria-pressed={scope === "all"}
              onClick={() => setScope("all")}
              className={cn(
                "h-6 rounded-md px-2 text-ui-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-border-focused",
                scope === "all"
                  ? "bg-selected text-foreground"
                  : "text-foreground-subtle hover:text-foreground",
              )}
            >
              All tasks
            </button>
          </div>

          <div className="relative inline-flex items-center">
            <select
              aria-label="Filter jobs by status"
              value={statusFilter}
              onChange={(event) =>
                setStatusFilter(event.currentTarget.value as JobStatusFilter)
              }
              className="h-7 appearance-none rounded-lg border border-border bg-surface pl-2 pr-6 text-ui-xs text-foreground-subtle transition-colors hover:border-border-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-border-focused"
            >
              {JOB_STATUS_FILTER_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <ChevronDown
              aria-hidden="true"
              className="pointer-events-none absolute right-1.5 size-3 text-foreground-subtlest"
            />
          </div>
        </div>
      </header>

      {error ? (
        <div className="shrink-0 border-b border-border px-3 py-2">
          <div
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-destructive/20 bg-destructive-soft px-2 py-1.5 text-ui-sm text-destructive"
          >
            <span className="min-w-0 flex-1 break-words">{error}</span>
            <button
              type="button"
              aria-label="Dismiss error"
              title="Dismiss"
              onClick={() => setError(null)}
              className="-mr-0.5 grid size-5 shrink-0 place-items-center rounded text-destructive/80 transition-colors hover:bg-hover hover:text-destructive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-border-focused"
            >
              <X aria-hidden="true" className="size-3.5" />
            </button>
          </div>
        </div>
      ) : null}

      <div className="min-h-0 flex-1 overflow-y-auto p-2">
        {!engineReady || !client ? (
          <PanelEmpty
            icon={WifiOff}
            title="Engine disconnected"
            description="Background jobs are reported by the local OpenCode engine. Reconnect the engine to inspect shell, subagent and media jobs."
          />
        ) : scope === "task" && !activeSessionId ? (
          <PanelEmpty
            icon={Activity}
            title="No active task session"
            description="This task does not have an engine session yet. Switch the scope to all tasks or open a task with a session."
          >
            <Button
              type="button"
              variant="secondary"
              size="xs"
              onClick={() => setScope("all")}
              className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-border-focused"
            >
              Show all tasks
            </Button>
          </PanelEmpty>
        ) : loading && sortedJobs.length === 0 ? (
          <PanelEmpty
            icon={LoaderCircle}
            spin
            title="Loading jobs"
            description="Reading background jobs from the engine."
          />
        ) : error && sortedJobs.length === 0 ? (
          <PanelEmpty
            icon={AlertTriangle}
            title="Could not load jobs"
            description="The engine returned an error while listing jobs. Check the alert above and try again."
          >
            <Button
              type="button"
              variant="secondary"
              size="xs"
              onClick={handleManualRefresh}
              className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-border-focused"
            >
              Retry
            </Button>
          </PanelEmpty>
        ) : sortedJobs.length === 0 ? (
          <PanelEmpty
            icon={Activity}
            title="No background jobs"
            description={emptyDescription}
          />
        ) : (
          <ul aria-label="Background jobs" className="space-y-1">
            {sortedJobs.map((job) => (
              <JobRow
                key={job.id}
                job={job}
                client={client}
                tasks={tasks}
                workspacePath={workspacePath}
                now={now}
                onRefreshJobs={refreshJobs}
                onOpenTask={openTask}
                onError={handleActionError}
              />
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
