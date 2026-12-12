import {
  Bot,
  Check,
  ChevronRight,
  CircleX,
  FilePenLine,
  FilePlus2,
  FileText,
  Globe2,
  Loader2,
  Search,
  ShieldAlert,
  Terminal,
} from "lucide-react"
import { useState } from "react"
import type { ToolCall } from "../../lib/data/types"
import { cn } from "../../lib/utils"

function ToolIcon({ kind }: { kind: ToolCall["kind"] }) {
  const className = "size-3.5"
  if (kind === "read") return <FileText className={className} />
  if (kind === "edit") return <FilePenLine className={className} />
  if (kind === "write") return <FilePlus2 className={className} />
  if (kind === "bash") return <Terminal className={className} />
  if (kind === "search") return <Search className={className} />
  if (kind === "web") return <Globe2 className={className} />
  return <Bot className={className} />
}

function StatusIcon({ status }: { status: ToolCall["status"] }) {
  if (status === "running") return <Loader2 className="size-3 animate-spin text-foreground-subtle" />
  if (status === "done") return <Check className="size-3 text-success" />
  if (status === "failed") return <CircleX className="size-3 text-destructive" />
  return <ShieldAlert className="size-3 text-warning" />
}

export function ToolCallCard({ tool }: { tool: ToolCall }) {
  const [expanded, setExpanded] = useState(false)
  const hasDetail = Boolean(tool.detail || tool.target)

  return (
    <div className="group">
      <button
        onClick={() => hasDetail && setExpanded((current) => !current)}
        className="flex w-full items-center gap-2 rounded-md px-1.5 py-1 text-left transition-colors hover:bg-surface/50"
      >
        <span
          className={cn(
            "shrink-0",
            tool.status === "awaiting_approval" ? "text-warning" : "text-foreground-subtlest",
          )}
        >
          <ToolIcon kind={tool.kind} />
        </span>
        <span className="shrink-0 text-ui-sm text-foreground-subtle">{tool.title}</span>
        {tool.target && (
          <span className="min-w-0 truncate font-mono text-ui-xs text-foreground-subtle">
            {tool.target}
          </span>
        )}
        {tool.additions !== undefined && (
          <span className="shrink-0 font-mono text-ui-2xs text-diff-added">+{tool.additions}</span>
        )}
        {tool.deletions !== undefined && (
          <span className="shrink-0 font-mono text-ui-2xs text-diff-removed">−{tool.deletions}</span>
        )}
        <span className="ml-auto flex shrink-0 items-center gap-1.5">
          {tool.duration && (
            <span className="font-mono text-ui-2xs text-foreground-subtlest">{tool.duration}</span>
          )}
          <StatusIcon status={tool.status} />
          {hasDetail && (
            <ChevronRight
              className={cn(
                "size-3 text-foreground-subtlest opacity-0 transition-all group-hover:opacity-100",
                expanded && "rotate-90 opacity-100",
              )}
            />
          )}
        </span>
      </button>

      {expanded && hasDetail && (
        <div className="pb-1 pl-7 pr-2 pt-1">
          <div className="whitespace-pre-wrap break-words font-mono text-ui-xs leading-5 text-foreground-subtle">
            {tool.detail ?? tool.target}
          </div>
        </div>
      )}
    </div>
  )
}
