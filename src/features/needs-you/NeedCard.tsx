import {
  AlertTriangle,
  ArrowRight,
  Check,
  Clock,
  FilePenLine,
  FileText,
  GitBranch,
  GitPullRequest,
  RotateCcw,
  Terminal,
  X,
} from "lucide-react"
import { Badge } from "../../components/ui/badge"
import { Button } from "../../components/ui/button"
import type { Approval, Need, Task, Workspace } from "../../lib/data/types"
import { useVulcanStore } from "../../lib/store/useVulcanStore"
import { cn, timeAgo } from "../../lib/utils"
import { findPendingApproval } from "./helpers"
import { NeedKindIcon, NeedKindLabel } from "./NeedKindIcon"
import { QuestionForm } from "./QuestionForm"

const focusRing = "focus-visible:ring-2 focus-visible:ring-input-border-focused"

const RISK_COPY: Record<Approval["risk"], string> = {
  low: "Low risk. Review the change before it runs.",
  medium: "Vulcan wants to modify the workspace. Review the change before it runs.",
  high: "This change touches sensitive files. Review it carefully before it runs.",
}

const RISK_VARIANT: Record<Approval["risk"], "neutral" | "warning" | "danger"> = {
  low: "neutral",
  medium: "warning",
  high: "danger",
}

export interface NeedCardProps {
  need: Need
  task?: Task
  workspace?: Workspace
}

export function NeedCard({ need, task, workspace }: NeedCardProps) {
  const messages = useVulcanStore((state) => state.messages)
  const approveApproval = useVulcanStore((state) => state.approveApproval)
  const denyApproval = useVulcanStore((state) => state.denyApproval)
  const resolveNeed = useVulcanStore((state) => state.resolveNeed)
  const dismissNeed = useVulcanStore((state) => state.dismissNeed)
  const openTask = useVulcanStore((state) => state.openTask)
  const setWorkbenchTab = useVulcanStore((state) => state.setWorkbenchTab)
  const retryTask = useVulcanStore((state) => state.retryTask)
  const acceptReview = useVulcanStore((state) => state.acceptReview)

  const pendingApproval =
    need.kind === "approval" ? findPendingApproval(messages[need.taskId], need) : undefined

  const titleId = `need-${need.id}-title`
  const taskTitle = task?.title ?? need.taskId
  const workspaceName = workspace?.name ?? task?.workspaceId ?? "Unknown workspace"
  const files = need.files ?? []

  const handleApprove = () => {
    if (pendingApproval) approveApproval(need.taskId, pendingApproval.id, "once")
    else resolveNeed(need.id)
  }

  const handleAllowSession = () => {
    if (pendingApproval) approveApproval(need.taskId, pendingApproval.id, "always")
  }

  const handleDeny = () => {
    if (pendingApproval) denyApproval(need.taskId, pendingApproval.id)
    else dismissNeed(need.id)
  }

  const handleOpenTask = () => openTask(need.taskId)

  const handleOpenReview = () => {
    openTask(need.taskId)
    setWorkbenchTab("changes")
  }

  const showSummaryDetail =
    need.kind === "stalled" || (need.kind === "review" && files.length === 0)

  const approvalTarget = pendingApproval?.target || need.detail
  const approvalAction = pendingApproval?.action
  const approvalIsCommand =
    approvalAction !== undefined && /bash|shell|exec|command/i.test(approvalAction)
  const ApprovalIcon = approvalIsCommand ? Terminal : FilePenLine

  return (
    <article
      aria-labelledby={titleId}
      className="group rounded-xl border border-border bg-surface/30 transition-colors hover:border-border-strong hover:bg-surface/45"
    >
      <div className="flex items-start gap-3 p-3">
        <NeedKindIcon kind={need.kind} className="mt-0.5" />

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <NeedKindLabel kind={need.kind} />
            <span aria-hidden="true" className="text-ui-2xs text-foreground-subtlest">
              ·
            </span>
            <span
              className="flex items-center gap-1 text-ui-2xs tabular-nums text-foreground-subtlest"
              title={new Date(need.createdAt).toLocaleString()}
            >
              <Clock className="size-2.5" aria-hidden="true" />
              {timeAgo(need.createdAt)}
            </span>
            {need.urgency === "high" ? (
              <span className="flex items-center gap-1 text-ui-2xs font-medium text-warning">
                <span aria-hidden="true" className="size-1.5 rounded-full bg-warning" />
                High
              </span>
            ) : null}
          </div>

          <h3 id={titleId} className="mt-1 text-ui-sm font-medium leading-5 text-foreground">
            {need.title}
          </h3>
          {showSummaryDetail && need.detail ? (
            <p className="mt-0.5 line-clamp-2 text-ui-xs leading-5 text-foreground-subtle">
              {need.detail}
            </p>
          ) : null}

          <div className="mt-1.5 flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-ui-2xs text-foreground-subtlest">
            <span className="max-w-48 truncate" title={workspaceName}>
              {workspaceName}
            </span>
            {workspace ? (
              <>
                <span aria-hidden="true" className="text-border-strong">
                  /
                </span>
                <span className="flex min-w-0 items-center gap-1">
                  <GitBranch className="size-2.5 shrink-0" aria-hidden="true" />
                  <span
                    className="max-w-40 truncate font-mono"
                    title={workspace.branch || undefined}
                  >
                    {workspace.branch || "no branch"}
                  </span>
                </span>
              </>
            ) : null}
            <span aria-hidden="true" className="text-border-strong">
              ·
            </span>
            <span className="max-w-56 truncate" title={taskTitle}>
              {taskTitle}
            </span>
          </div>
        </div>

        <button
          type="button"
          aria-label={`Dismiss "${need.title}" from the queue`}
          title="Dismiss"
          onClick={() => dismissNeed(need.id)}
          className={cn(
            "grid size-6 shrink-0 place-items-center rounded-md text-foreground-subtlest transition-colors",
            "hover:bg-hover hover:text-foreground",
            focusRing,
          )}
        >
          <X className="size-3.5" aria-hidden="true" />
        </button>
      </div>

      <div className="space-y-2.5 px-3 pb-3">
        {need.kind === "approval" ? (
          <>
            <div className="rounded-lg border border-border bg-background/50 px-2.5 py-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-ui-2xs font-medium uppercase tracking-[0.1em] text-foreground-subtlest">
                  <ApprovalIcon className="size-3" aria-hidden="true" />
                  {approvalAction ?? "Request"}
                </span>
                {pendingApproval ? (
                  <Badge
                    size="sm"
                    variant={RISK_VARIANT[pendingApproval.risk]}
                    className="capitalize"
                  >
                    {pendingApproval.risk} risk
                  </Badge>
                ) : null}
              </div>
              <code className="mt-1.5 block whitespace-pre-wrap break-all font-mono text-ui-xs leading-5 text-foreground">
                {approvalTarget}
              </code>
            </div>
            <p className="text-ui-xs leading-5 text-foreground-subtle">
              {pendingApproval
                ? RISK_COPY[pendingApproval.risk]
                : "No pending request was found. It may have been handled already."}
            </p>
            <div className="flex flex-wrap items-center gap-1.5">
              <Button
                type="button"
                size="sm"
                variant="primary"
                onClick={handleApprove}
                className={focusRing}
              >
                <Check className="size-3" aria-hidden="true" />
                Approve
              </Button>
              {pendingApproval ? (
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={handleAllowSession}
                  className={focusRing}
                >
                  Allow for session
                </Button>
              ) : null}
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={handleDeny}
                className={cn(focusRing, "text-foreground-subtle")}
              >
                <X className="size-3" aria-hidden="true" />
                Deny
              </Button>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={handleOpenTask}
                className={cn(focusRing, "ml-auto text-foreground-subtle")}
              >
                Open task
                <ArrowRight className="size-3" aria-hidden="true" />
              </Button>
            </div>
          </>
        ) : null}

        {need.kind === "review" ? (
          <>
            {files.length > 0 ? (
              <div className="overflow-hidden rounded-lg border border-border bg-background/50">
                <div className="flex items-center justify-between gap-2 border-b border-border-subtle px-2.5 py-1.5">
                  <span className="flex items-center gap-1.5 text-ui-2xs font-medium uppercase tracking-[0.1em] text-foreground-subtlest">
                    <FileText className="size-3" aria-hidden="true" />
                    Changed files
                  </span>
                  <span className="font-mono text-ui-2xs tabular-nums text-foreground-subtlest">
                    {files.length}
                  </span>
                </div>
                <ul className="divide-y divide-border-subtle">
                  {files.slice(0, 6).map((file) => (
                    <li key={file} className="flex items-center gap-2 px-2.5 py-1.5">
                      <FileText
                        className="size-3 shrink-0 text-foreground-subtlest"
                        aria-hidden="true"
                      />
                      <span
                        className="min-w-0 truncate font-mono text-ui-xs text-foreground-subtle"
                        title={file}
                      >
                        {file}
                      </span>
                    </li>
                  ))}
                </ul>
                {files.length > 6 ? (
                  <div className="border-t border-border-subtle px-2.5 py-1.5 text-ui-2xs text-foreground-subtlest">
                    +{files.length - 6} more file{files.length - 6 === 1 ? "" : "s"}
                  </div>
                ) : null}
              </div>
            ) : null}
            <div className="flex flex-wrap items-center gap-1.5">
              <Button
                type="button"
                size="sm"
                variant="primary"
                onClick={handleOpenReview}
                className={focusRing}
              >
                <GitPullRequest className="size-3" aria-hidden="true" />
                Review
              </Button>
              {task ? (
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={() => acceptReview(need.taskId)}
                  className={focusRing}
                >
                  <Check className="size-3" aria-hidden="true" />
                  Accept
                </Button>
              ) : null}
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => dismissNeed(need.id)}
                className={cn(focusRing, "ml-auto text-foreground-subtle")}
              >
                Dismiss
              </Button>
            </div>
          </>
        ) : null}

        {need.kind === "failed" ? (
          <>
            <div className="rounded-lg border border-destructive/20 bg-destructive-soft px-2.5 py-2">
              <div className="flex items-center gap-1.5 text-ui-2xs font-medium uppercase tracking-[0.1em] text-destructive">
                <AlertTriangle className="size-3" aria-hidden="true" />
                Error
              </div>
              <p className="mt-1 whitespace-pre-wrap break-words text-ui-xs leading-5 text-destructive">
                {need.detail}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <Button
                type="button"
                size="sm"
                variant="primary"
                onClick={() => retryTask(need.taskId)}
                className={focusRing}
              >
                <RotateCcw className="size-3" aria-hidden="true" />
                Retry
              </Button>
              <Button
                type="button"
                size="sm"
                variant="secondary"
                onClick={handleOpenTask}
                className={focusRing}
              >
                Open
                <ArrowRight className="size-3" aria-hidden="true" />
              </Button>
            </div>
          </>
        ) : null}

        {need.kind === "question" ? <QuestionForm need={need} /> : null}

        {need.kind === "stalled" ? (
          <div className="flex flex-wrap items-center gap-1.5">
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={handleOpenTask}
              className={focusRing}
            >
              Open
              <ArrowRight className="size-3" aria-hidden="true" />
            </Button>
          </div>
        ) : null}
      </div>
    </article>
  )
}
