import { ArrowRight, Check, Clock, GitBranch, GitPullRequest, X } from "lucide-react"
import { Button } from "../../components/ui/button"
import type { Approval, Message, Need, Task, Workspace } from "../../lib/data/types"
import { useVulcanStore } from "../../lib/store/useVulcanStore"
import { cn, timeAgo } from "../../lib/utils"
import { NeedKindIcon, NeedKindLabel } from "./NeedKindIcon"

function findPendingApproval(messages: Message[] | undefined, need: Need): Approval | undefined {
  const pending = (messages ?? []).flatMap((message) =>
    message.approval && message.approval.status === "pending" ? [message.approval] : [],
  )
  if (pending.length <= 1) return pending[0]

  const title = need.title.toLowerCase()
  return (
    pending.find(
      (approval) =>
        title.includes(approval.target.toLowerCase()) ||
        approval.title.toLowerCase() === title,
    ) ?? pending[0]
  )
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

  const pendingApproval =
    need.kind === "approval" ? findPendingApproval(messages[need.taskId], need) : undefined

  const titleId = `need-${need.id}-title`
  const taskTitle = task?.title ?? need.taskId
  const workspaceName = workspace?.name ?? task?.workspaceId ?? "Unknown workspace"

  const handleApprove = () => {
    if (pendingApproval) approveApproval(need.taskId, pendingApproval.id)
    else resolveNeed(need.id)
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

  return (
    <article
      aria-labelledby={titleId}
      className="group flex items-start gap-3 border-b border-border-subtle px-2 py-3 transition-colors last:border-b-0 hover:bg-surface/25"
    >
      <NeedKindIcon kind={need.kind} />

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <NeedKindLabel kind={need.kind} />
          <span className="text-ui-2xs text-foreground-subtlest">·</span>
          <span className="flex items-center gap-1 text-ui-2xs tabular-nums text-foreground-subtlest">
            <Clock className="size-2.5" />
            {timeAgo(need.createdAt)}
          </span>
          {need.urgency === "high" && (
            <span className="flex items-center gap-1 text-ui-2xs text-warning">
              <span className="size-1 rounded-full bg-warning" />
              High
            </span>
          )}
        </div>

        <h3
          id={titleId}
          className="mt-0.5 text-ui-sm font-medium leading-5 text-foreground"
        >
          {need.title}
        </h3>
        <p className="mt-0.5 line-clamp-2 text-ui-xs leading-5 text-foreground-subtle">
          {need.detail}
        </p>

        <div className="mt-1 flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-ui-2xs text-foreground-subtlest">
          <span className="truncate">{workspaceName}</span>
          {workspace && (
            <>
              <span className="text-border-strong">/</span>
              <span className="flex min-w-0 items-center gap-1">
                <GitBranch className="size-2.5 shrink-0" />
                <span className="max-w-40 truncate font-mono">{workspace.branch}</span>
              </span>
            </>
          )}
          <span className="text-border-strong">·</span>
          <span className="max-w-52 truncate">{taskTitle}</span>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1 pt-0.5">
        {need.kind === "approval" ? (
          <>
            <Button type="button" size="sm" variant="primary" onClick={handleApprove}>
              <Check className="size-3" />
              Approve
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={handleDeny}
              className="opacity-0 transition-opacity group-hover:opacity-100"
            >
              <X className="size-3" />
              Deny
            </Button>
          </>
        ) : need.kind === "review" ? (
          <Button type="button" size="sm" variant="primary" onClick={handleOpenReview}>
            <GitPullRequest className="size-3" />
            Review
          </Button>
        ) : (
          <Button type="button" size="sm" variant="secondary" onClick={handleOpenTask}>
            Open
            <ArrowRight className="size-3" />
          </Button>
        )}

        <button
          aria-label={`Dismiss "${need.title}" from the queue`}
          onClick={() => dismissNeed(need.id)}
          className={cn(
            "grid size-6 place-items-center rounded-md text-foreground-subtlest opacity-0 transition-opacity hover:bg-surface hover:text-foreground group-hover:opacity-100",
          )}
        >
          <X className="size-3" />
        </button>
      </div>
    </article>
  )
}
