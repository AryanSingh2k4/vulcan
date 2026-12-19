import { AlertCircle, ChevronDown, Minimize2, RefreshCw } from "lucide-react"
import { useCallback, useEffect, useRef, useState } from "react"
import type { Task } from "../../lib/data/types"
import {
  getContextUsage,
  type EngineContextUsage,
} from "../../lib/engine/extras"
import { useEngineEvents } from "../../lib/engine/useEngineEvents"
import { getLiveClient, useVulcanStore } from "../../lib/store/useVulcanStore"
import { cn } from "../../lib/utils"
import { modelRefDisplayLabel } from "../settings/displayHelpers"
import {
  contextLevel,
  contextPercent,
  formatTokenCount,
  sortContextBuckets,
} from "./chatExtras"

const CONTEXT_EVENT_TYPES = [
  "session.usage.updated",
  "session.usage.recorded",
  "session.step.ended",
  "session.compaction.ended",
  "session.idle",
] as const

const errorMessage = (error: unknown) =>
  error instanceof Error ? error.message : String(error)

export function ContextUsage({ task }: { task: Task }) {
  const connected = useVulcanStore((state) => state.engine.connected)
  const compactTask = useVulcanStore((state) => state.compactTask)
  const [usage, setUsage] = useState<EngineContextUsage | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [open, setOpen] = useState(false)
  const [compacting, setCompacting] = useState(false)
  const requestRef = useRef(0)
  const sessionId = task.sessionId

  const load = useCallback(async () => {
    const request = requestRef.current + 1
    requestRef.current = request
    const client = getLiveClient()
    if (!client || !sessionId || !connected) {
      setLoading(false)
      setUsage(null)
      setError(null)
      return
    }
    setLoading(true)
    try {
      const next = await getContextUsage(client, sessionId)
      if (requestRef.current !== request) return
      setUsage(next)
      setError(null)
    } catch (cause) {
      if (requestRef.current !== request) return
      setError(errorMessage(cause))
    } finally {
      if (requestRef.current === request) setLoading(false)
    }
  }, [connected, sessionId])

  useEffect(() => {
    setUsage(null)
    setError(null)
  }, [task.id, sessionId])

  useEffect(() => {
    void load()
  }, [load, task.status])

  useEngineEvents((event) => {
    const data = event?.data ?? {}
    const eventSessionID =
      data.sessionID ?? data.session?.id ?? data.sessionId ?? event?.sessionID
    if (eventSessionID && sessionId && eventSessionID !== sessionId) return
    void load()
  }, CONTEXT_EVENT_TYPES)

  async function handleCompact() {
    if (!connected || !sessionId || compacting) return
    setCompacting(true)
    try {
      await compactTask(task.id)
    } finally {
      setCompacting(false)
      void load()
    }
  }

  if (!sessionId) return null

  if (!usage) {
    if (loading) {
      return (
        <div className="flex min-h-7 items-center gap-1.5 px-2 text-ui-xs text-foreground-subtlest">
          <RefreshCw
            className="size-3 animate-spin motion-reduce:animate-none"
            aria-hidden="true"
          />
          <span>Loading context usage…</span>
        </div>
      )
    }
    if (error) {
      return (
        <div className="flex min-h-7 items-center gap-1.5 px-2 text-ui-xs text-destructive-surface-foreground">
          <AlertCircle className="size-3.5 shrink-0" aria-hidden="true" />
          <span className="min-w-0 max-w-96 truncate" title={error}>
            Context usage unavailable: {error}
          </span>
          <button
            type="button"
            onClick={() => void load()}
            aria-label="Retry context usage"
            title="Retry context usage"
            className="grid size-5 shrink-0 place-items-center rounded-md text-foreground-subtle transition-colors hover:bg-hover hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-border-focused"
          >
            <RefreshCw className="size-3" aria-hidden="true" />
          </button>
        </div>
      )
    }
    if (!connected) return null
    return (
      <div className="flex min-h-7 items-center px-2 text-ui-xs text-foreground-subtlest">
        Context usage has not been reported yet.
      </div>
    )
  }

  const total = usage.estimatedTotal
  const limit = usage.window?.limit ?? 0
  const percent = contextPercent(total, limit)
  const level = contextLevel(total, usage.window)
  const buckets = sortContextBuckets(usage.buckets)
  const textTone =
    level === "danger"
      ? "text-destructive"
      : level === "warning"
        ? "text-warning"
        : "text-foreground-subtle"
  const barTone =
    level === "danger"
      ? "bg-destructive"
      : level === "warning"
        ? "bg-warning"
        : "bg-icon-blue"
  const modelLabel = usage.window?.model
    ? modelRefDisplayLabel(`${usage.window.model.providerID}/${usage.window.model.id}`)
    : "Unknown model"
  const trigger = usage.window?.compactionTrigger
  const measured = usage.window?.measured

  return (
    <div className="relative flex min-h-7 items-center">
      <button
        type="button"
        aria-expanded={open}
        aria-label="Context usage details"
        onClick={() => setOpen((current) => !current)}
        className="inline-flex h-7 min-w-0 items-center gap-2 rounded-lg px-2 text-ui-xs text-foreground-subtle transition-colors hover:bg-hover hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-border-focused"
      >
        {percent !== null ? (
          <>
            <span
              className="relative h-1.5 w-16 shrink-0 overflow-hidden rounded-full bg-surface-hover"
              aria-hidden="true"
            >
              <span
                className={cn("absolute inset-y-0 left-0 rounded-full", barTone)}
                style={{ width: `${Math.min(100, Math.max(0, percent))}%` }}
              />
            </span>
            <span className={cn("shrink-0 tabular-nums", textTone)}>{percent}%</span>
            <span className="min-w-0 truncate tabular-nums">
              {formatTokenCount(total)} / {formatTokenCount(limit)}
            </span>
          </>
        ) : (
          <span className="tabular-nums">{formatTokenCount(total)} tokens</span>
        )}
        {usage.compactionCount > 0 ? (
          <span className="shrink-0 rounded-md bg-surface px-1.5 py-0.5 text-ui-xs text-foreground-subtle">
            Compacted {usage.compactionCount}×
          </span>
        ) : null}
        {loading ? (
          <RefreshCw
            className="size-3 shrink-0 animate-spin motion-reduce:animate-none"
            aria-hidden="true"
          />
        ) : null}
        <ChevronDown
          className={cn(
            "size-3.5 shrink-0 transition-transform",
            open ? "rotate-180" : "rotate-0",
          )}
          aria-hidden="true"
        />
      </button>

      {open ? (
        <div
          role="region"
          aria-label="Context usage details"
          className="absolute bottom-full left-0 z-40 mb-2 w-[min(26rem,calc(100vw-2rem))] overflow-hidden rounded-xl border border-popover-border bg-popover text-foreground shadow-panel"
        >
          <div className="flex items-center justify-between gap-2 border-b border-border/60 px-3 py-2">
            <span className="text-ui-sm font-medium text-foreground">Context</span>
            <span
              className="min-w-0 truncate font-mono text-ui-xs text-foreground-subtle"
              title={modelLabel}
            >
              {modelLabel}
            </span>
          </div>

          <div className="max-h-[min(60vh,22rem)] overflow-y-auto p-2">
            <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1 px-1 pb-2 text-ui-xs">
              <dt className="text-foreground-subtle">Estimated</dt>
              <dd className="text-right tabular-nums text-foreground">
                {formatTokenCount(total)} tokens
              </dd>
              <dt className="text-foreground-subtle">Window limit</dt>
              <dd className="text-right tabular-nums text-foreground">
                {limit > 0 ? `${formatTokenCount(limit)} tokens` : "Unknown"}
              </dd>
              {typeof measured === "number" ? (
                <>
                  <dt className="text-foreground-subtle">Measured</dt>
                  <dd className="text-right tabular-nums text-foreground">
                    {formatTokenCount(measured)} tokens
                  </dd>
                </>
              ) : null}
              {typeof trigger === "number" && trigger > 0 ? (
                <>
                  <dt className="text-foreground-subtle">Compaction trigger</dt>
                  <dd className="text-right tabular-nums text-foreground">
                    {formatTokenCount(trigger)} tokens
                  </dd>
                </>
              ) : null}
              <dt className="text-foreground-subtle">Compactions</dt>
              <dd className="text-right tabular-nums text-foreground">
                {usage.compactionCount}
                {usage.compacted ? " (compacted)" : ""}
              </dd>
            </dl>

            <div className="mt-1 border-t border-border/60 px-1 pt-2">
              <div className="flex items-center justify-between text-ui-xs text-foreground-subtle">
                <span>Breakdown</span>
                <span>{buckets.length} buckets</span>
              </div>
              {buckets.length === 0 ? (
                <p className="mt-1 text-ui-xs text-foreground-subtlest">
                  No bucket breakdown reported.
                </p>
              ) : (
                <ul className="mt-1 flex flex-col gap-0.5">
                  {buckets.map((bucket) => (
                    <li
                      key={bucket.id}
                      className="flex items-baseline justify-between gap-3 rounded-md px-1 py-1 text-ui-xs"
                    >
                      <span
                        className="min-w-0 truncate text-foreground"
                        title={bucket.id}
                      >
                        {bucket.id || "bucket"}
                      </span>
                      <span className="shrink-0 tabular-nums text-foreground-subtle">
                        {formatTokenCount(bucket.tokens)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {error ? (
              <p className="mt-2 rounded-md border border-destructive/25 bg-destructive-surface px-2 py-1 text-ui-xs text-destructive-surface-foreground">
                {error}
              </p>
            ) : null}
          </div>

          <div className="flex items-center justify-between gap-2 border-t border-border/60 px-3 py-2">
            <button
              type="button"
              onClick={() => void load()}
              disabled={loading || !connected || !sessionId}
              aria-label="Refresh context usage"
              className="inline-flex h-7 items-center gap-1.5 rounded-lg px-2 text-ui-xs text-foreground-subtle transition-colors hover:bg-hover hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-border-focused disabled:cursor-default disabled:opacity-50"
            >
              <RefreshCw
                className={cn(
                  "size-3.5",
                  loading ? "animate-spin motion-reduce:animate-none" : "",
                )}
                aria-hidden="true"
              />
              Refresh
            </button>
            <button
              type="button"
              onClick={() => void handleCompact()}
              disabled={!connected || !sessionId || compacting}
              className="inline-flex h-7 items-center gap-1.5 rounded-lg border border-border bg-surface px-2.5 text-ui-xs font-medium text-foreground transition-colors hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-border-focused disabled:cursor-default disabled:opacity-50"
            >
              <Minimize2 className="size-3.5" aria-hidden="true" />
              {compacting ? "Compacting…" : "Compact context"}
            </button>
          </div>
        </div>
      ) : null}
    </div>
  )
}
