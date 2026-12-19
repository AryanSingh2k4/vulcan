import { useId, useState } from "react"
import {
  Activity,
  Bot,
  ChevronRight,
  Code,
  ExternalLink,
  Film,
  Image as ImageIcon,
  LoaderCircle,
  SquareTerminal,
  Trash2,
  X,
} from "lucide-react"
import type { OpenCodeClient } from "@opencode/client"
import { Badge } from "../../../components/ui/badge"
import { Button } from "../../../components/ui/button"
import { StatusDot } from "../../../components/ui/status-dot"
import type { Task } from "../../../lib/data/types"
import { cancelJob, removeShell, type EngineJob } from "../../../lib/engine/extras"
import { cn } from "../../../lib/utils"
import {
  findTaskForSession,
  formatDuration,
  formatJobStarted,
  jobDirectory,
  jobDurationMs,
  jobSessionLabel,
  jobStatusLabel,
  jobStatusTone,
  jobTitle,
  shortId,
} from "../jobsHelpers"
import { ShellOutput } from "./ShellOutput"

interface JobRowProps {
  job: EngineJob
  client: OpenCodeClient
  tasks: readonly Task[]
  workspacePath: string
  now: number
  onRefreshJobs: () => Promise<void>
  onOpenTask: (taskId: string) => void
  onError: (message: string) => void
}

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

function KindIcon({ kind }: { kind: string }) {
  const className = "size-3"
  switch (kind) {
    case "shell":
      return <SquareTerminal aria-hidden="true" className={className} />
    case "subagent":
      return <Bot aria-hidden="true" className={className} />
    case "image":
      return <ImageIcon aria-hidden="true" className={className} />
    case "video":
      return <Film aria-hidden="true" className={className} />
    case "codemode":
      return <Code aria-hidden="true" className={className} />
    default:
      return <Activity aria-hidden="true" className={className} />
  }
}

const actionButtonClass =
  "h-5 px-1.5 text-ui-2xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-border-focused"

export function JobRow({
  job,
  client,
  tasks,
  workspacePath,
  now,
  onRefreshJobs,
  onOpenTask,
  onError,
}: JobRowProps) {
  const [expanded, setExpanded] = useState(false)
  const [busyAction, setBusyAction] = useState<"cancel" | "remove" | null>(null)
  const outputId = useId()

  const title = jobTitle(job)
  const tone = jobStatusTone(job.status)
  const statusLabel = jobStatusLabel(job.status)
  const running = job.status === "running"
  const task = findTaskForSession(job.sessionID, tasks)
  const sessionLabel = jobSessionLabel(job, tasks)
  const directory = jobDirectory(job, tasks, workspacePath)
  const startedAt = job.time?.started
  const startedLabel =
    typeof startedAt === "number" ? formatJobStarted(startedAt) : ""
  const startedTitle =
    typeof startedAt === "number" && Number.isFinite(startedAt)
      ? new Date(startedAt).toLocaleString()
      : undefined
  const duration = formatDuration(jobDurationMs(job, now))

  const shellID = job.kind === "shell" ? job.shellID : undefined
  const hasOutput = Boolean(shellID)
  const childSessionID = job.childSessionID
  const childTask = childSessionID
    ? tasks.find((item) => item.id === childSessionID)
    : undefined

  const command = job.command?.trim()
  const showCommand = Boolean(command && command !== title)

  async function handleCancel() {
    if (busyAction) return
    setBusyAction("cancel")
    try {
      await cancelJob(client, job.id)
      await onRefreshJobs()
    } catch (cause) {
      onError(`Could not cancel job: ${messageOf(cause)}`)
    } finally {
      setBusyAction(null)
    }
  }

  async function handleRemoveShell() {
    if (!shellID || busyAction) return
    setBusyAction("remove")
    try {
      await removeShell(client, directory, shellID)
      setExpanded(false)
      await onRefreshJobs()
    } catch (cause) {
      onError(`Could not remove shell: ${messageOf(cause)}`)
    } finally {
      setBusyAction(null)
    }
  }

  return (
    <li className="rounded-lg px-2 py-2 transition-colors hover:bg-surface/40">
      <div className="flex items-start gap-2.5">
        <span
          className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-md border border-border bg-surface text-foreground-subtle"
          title={`Job kind: ${job.kind}`}
        >
          <KindIcon kind={job.kind} />
        </span>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-start justify-between gap-x-2 gap-y-1">
            <p className="min-w-0 break-words text-ui-caption font-medium leading-snug text-foreground">
              {title}
            </p>
            <Badge variant={tone} size="sm" className="shrink-0 gap-1.5">
              <StatusDot tone={tone} pulse={running} />
              {statusLabel}
            </Badge>
          </div>

          <div className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-ui-xs text-foreground-subtlest">
            <span
              className="min-w-0 max-w-full truncate"
              title={task ? sessionLabel : job.sessionID || undefined}
            >
              {sessionLabel}
            </span>
            <span aria-hidden="true">·</span>
            <span title={startedTitle}>
              {startedLabel ? `Started ${startedLabel}` : "Start time unknown"}
            </span>
            <span aria-hidden="true">·</span>
            <span
              className="font-mono tabular-nums text-foreground-subtle"
              title="Duration"
            >
              {duration}
            </span>
          </div>

          {job.kind === "shell" && showCommand ? (
            <code className="mt-1 block whitespace-pre-wrap break-words font-mono text-ui-xs leading-relaxed text-foreground-subtle">
              {job.command}
            </code>
          ) : null}

          {job.kind === "subagent" ? (
            <div className="mt-1 space-y-0.5 text-ui-xs leading-relaxed text-foreground-subtle">
              {job.agent || job.description ? (
                <p className="break-words">
                  {job.agent ? (
                    <span>
                      Agent{" "}
                      <span className="font-mono text-foreground">{job.agent}</span>
                    </span>
                  ) : null}
                  {job.agent && job.description ? (
                    <span aria-hidden="true" className="text-foreground-subtlest">
                      {" "}
                      ·{" "}
                    </span>
                  ) : null}
                  {job.description ? <span>{job.description}</span> : null}
                </p>
              ) : null}
              {childSessionID ? (
                <p className="text-foreground-subtlest">
                  Child session{" "}
                  <code className="break-all font-mono text-foreground-subtle">
                    {childSessionID}
                  </code>
                </p>
              ) : null}
            </div>
          ) : null}

          {job.kind === "image" || job.kind === "video" ? (
            <div className="mt-1 space-y-0.5 text-ui-xs leading-relaxed text-foreground-subtlest">
              {job.path ? (
                <p className="break-all font-mono text-foreground-subtle">{job.path}</p>
              ) : null}
              {job.model ? (
                <p>
                  Model{" "}
                  <span className="font-mono text-foreground-subtle">{job.model}</span>
                </p>
              ) : null}
            </div>
          ) : null}

          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            {hasOutput ? (
              <Button
                type="button"
                variant="ghost"
                size="xs"
                aria-expanded={expanded}
                aria-controls={outputId}
                aria-label={
                  expanded ? `Hide output for ${title}` : `Show output for ${title}`
                }
                onClick={() => setExpanded((value) => !value)}
                className={cn(actionButtonClass, "text-foreground-subtle hover:text-foreground")}
              >
                <ChevronRight
                  aria-hidden="true"
                  className={cn(
                    "size-3 transition-transform motion-reduce:transition-none",
                    expanded && "rotate-90",
                  )}
                />
                Output
              </Button>
            ) : null}

            {job.kind === "subagent" && childSessionID && childTask ? (
              <Button
                type="button"
                variant="secondary"
                size="xs"
                onClick={() => onOpenTask(childSessionID)}
                aria-label={`Open child session ${shortId(childSessionID)} in a task`}
                className={actionButtonClass}
              >
                <ExternalLink aria-hidden="true" className="size-3" />
                Open session
              </Button>
            ) : null}

            {running ? (
              <Button
                type="button"
                variant="danger-ghost"
                size="xs"
                disabled={busyAction !== null}
                onClick={() => void handleCancel()}
                aria-label={`Cancel job ${title}`}
                className={actionButtonClass}
              >
                {busyAction === "cancel" ? (
                  <LoaderCircle
                    aria-hidden="true"
                    className="size-3 animate-spin motion-reduce:animate-none"
                  />
                ) : (
                  <X aria-hidden="true" className="size-3" />
                )}
                {busyAction === "cancel" ? "Cancelling…" : "Cancel"}
              </Button>
            ) : null}

            {hasOutput && !running ? (
              <Button
                type="button"
                variant="danger-ghost"
                size="xs"
                disabled={busyAction !== null}
                onClick={() => void handleRemoveShell()}
                aria-label={`Remove shell for ${title}`}
                className={actionButtonClass}
              >
                {busyAction === "remove" ? (
                  <LoaderCircle
                    aria-hidden="true"
                    className="size-3 animate-spin motion-reduce:animate-none"
                  />
                ) : (
                  <Trash2 aria-hidden="true" className="size-3" />
                )}
                {busyAction === "remove" ? "Removing…" : "Remove shell"}
              </Button>
            ) : null}
          </div>

          {hasOutput ? (
            <div id={outputId}>
              {expanded && shellID ? (
                <ShellOutput
                  id={`${outputId}-panel`}
                  client={client}
                  directory={directory}
                  shellID={shellID}
                  running={running}
                  title={title}
                />
              ) : null}
            </div>
          ) : null}
        </div>
      </div>
    </li>
  )
}
