import { Check, ChevronRight, Loader2, ShieldAlert, X } from "lucide-react"
import { useId, useState } from "react"
import type { ToolCall } from "../../lib/data/types"
import { cn } from "../../lib/utils"

/** Open state survives remounts (virtualized lists remount rows). */
const openState = new Map<string, boolean>()

const STATUS_LABEL: Record<ToolCall["status"], string> = {
  running: "Running",
  done: "Completed",
  failed: "Failed",
  awaiting_approval: "Waiting for approval",
}

function StatusIcon({ status }: { status: ToolCall["status"] }) {
  if (status === "running") {
    return <Loader2 className="size-3.5 animate-spin text-foreground-subtle" aria-hidden="true" />
  }
  if (status === "done") {
    return <Check className="size-3.5 text-success" aria-hidden="true" />
  }
  if (status === "failed") {
    return <X className="size-3.5 text-destructive" aria-hidden="true" />
  }
  return <ShieldAlert className="size-3.5 text-warning" aria-hidden="true" />
}

/**
 * Flat tool-call line: status icon, verb, mono target, metric, hover chevron.
 * No card chrome while collapsed; the detail body is a single bordered block.
 */
export function ToolCallCard({ tool }: { tool: ToolCall }) {
  const [expanded, setExpanded] = useState(() => openState.get(tool.id) ?? false)
  const detailId = useId()
  const hasDetail = Boolean(tool.detail || tool.target || tool.additions || tool.deletions)
  const hasDiff = tool.additions !== undefined || tool.deletions !== undefined
  const statusLabel = STATUS_LABEL[tool.status]

  function toggle() {
    setExpanded((current) => {
      const next = !current
      openState.set(tool.id, next)
      return next
    })
  }

  const row = (
    <>
      <span className="grid size-4 shrink-0 place-items-center">
        <StatusIcon status={tool.status} />
        <span className="sr-only">{statusLabel}</span>
      </span>

      <span className="shrink-0 whitespace-nowrap text-foreground-subtle">{tool.title}</span>

      {tool.target && (
        <span className="min-w-0 truncate font-mono text-ui-sm text-foreground-subtle">
          {tool.target}
        </span>
      )}

      <span className="ml-auto flex shrink-0 items-center gap-2">
        {tool.duration && (
          <span className="font-mono text-ui-xs tabular-nums text-foreground-subtlest">
            {tool.duration}
          </span>
        )}
        {tool.additions !== undefined && (
          <span className="font-mono text-ui-xs tabular-nums text-diff-added">
            +{tool.additions}
          </span>
        )}
        {tool.deletions !== undefined && (
          <span className="font-mono text-ui-xs tabular-nums text-diff-removed">
            -{tool.deletions}
          </span>
        )}
        {hasDetail && (
          <ChevronRight
            aria-hidden="true"
            className={cn(
              "size-4 shrink-0 text-foreground-subtlest opacity-0 transition-all duration-200",
              "group-hover/tool-summary:opacity-100 group-focus-visible/tool-summary:opacity-100",
              expanded && "rotate-90 opacity-100",
            )}
          />
        )}
      </span>
    </>
  )

  if (!hasDetail) {
    return (
      <div className="flex min-h-8 w-full items-center gap-2 px-2 text-left text-ui-base">
        {row}
      </div>
    )
  }

  return (
    <div className="w-full min-w-0">
      <button
        type="button"
        aria-expanded={expanded}
        aria-controls={expanded ? detailId : undefined}
        onClick={toggle}
        className="group/tool-summary flex min-h-8 w-full items-center gap-2 rounded-lg px-2 text-left text-ui-base transition-colors hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-border-focused"
      >
        {row}
      </button>

      {expanded && (
        <div
          id={detailId}
          className="mt-1 rounded-lg border border-border bg-surface p-3 font-mono text-ui-sm"
        >
          {tool.target && (
            <div className="whitespace-pre-wrap break-words text-foreground-subtle">
              {tool.kind === "bash" && (
                <span className="select-none text-foreground-subtlest">$ </span>
              )}
              {tool.target}
            </div>
          )}
          {tool.detail && tool.detail !== tool.target && (
            <div
              className={cn(
                "max-h-60 overflow-auto whitespace-pre-wrap break-words text-foreground-subtle",
                tool.target && "mt-2 border-t border-border pt-2",
              )}
            >
              {tool.detail}
            </div>
          )}
          {hasDiff && (
            <div className="mt-2 flex items-center gap-2 text-ui-xs tabular-nums">
              {tool.additions !== undefined && (
                <span className="text-diff-added">+{tool.additions}</span>
              )}
              {tool.deletions !== undefined && (
                <span className="text-diff-removed">-{tool.deletions}</span>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
