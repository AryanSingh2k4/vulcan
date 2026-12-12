import { Check, ChevronRight, FilePenLine, X } from "lucide-react"
import { Button } from "../../components/ui/button"
import type { Approval } from "../../lib/data/types"
import { useVulcanStore } from "../../lib/store/useVulcanStore"

export function ApprovalCard({ approval, taskId }: { approval: Approval; taskId: string }) {
  const approve = useVulcanStore((state) => state.approveApproval)
  const deny = useVulcanStore((state) => state.denyApproval)
  const setWorkbenchTab = useVulcanStore((state) => state.setWorkbenchTab)
  const pending = approval.status === "pending"

  return (
    <div className="mt-3 rounded-xl border border-border bg-panel">
      <div className="px-3 py-2.5">
        <div className="flex items-center gap-2">
          <span className="text-ui-2xs font-medium uppercase tracking-[0.1em] text-foreground-subtlest">
            Approval required
          </span>
          <span className="text-ui-2xs text-foreground-subtlest">·</span>
          <span className="text-ui-2xs capitalize text-foreground-subtlest">
            {approval.risk} risk
          </span>
        </div>

        <div className="mt-1 text-ui-base font-medium text-foreground">{approval.title}</div>
        <p className="mt-0.5 text-ui-xs text-foreground-subtle">
          Vulcan wants to modify the workspace. Review the change before it runs.
        </p>

        <button
          onClick={() => setWorkbenchTab("changes")}
          className="mt-2 flex w-full items-center gap-2 rounded-md bg-background px-2.5 py-1.5 text-left transition-colors hover:bg-surface"
        >
          <FilePenLine className="size-3 shrink-0 text-foreground-subtlest" />
          <span className="min-w-0 flex-1 truncate font-mono text-ui-xs text-foreground-subtle">
            {approval.target}
          </span>
          {approval.additions !== undefined && (
            <span className="shrink-0 font-mono text-ui-2xs text-diff-added">
              +{approval.additions}
            </span>
          )}
          {approval.deletions !== undefined && (
            <span className="shrink-0 font-mono text-ui-2xs text-diff-removed">
              −{approval.deletions}
            </span>
          )}
          <ChevronRight className="size-3 shrink-0 text-foreground-subtlest" />
        </button>

        {pending ? (
          <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
            <Button size="sm" variant="primary" onClick={() => approve(taskId, approval.id)}>
              <Check className="size-3" />
              Allow once
            </Button>
            <Button size="sm" variant="secondary" onClick={() => approve(taskId, approval.id)}>
              Allow for session
            </Button>
            <Button size="sm" variant="ghost" onClick={() => deny(taskId, approval.id)}>
              <X className="size-3" />
              Deny
            </Button>
          </div>
        ) : (
          <div className="mt-2 flex items-center gap-1.5 text-ui-xs">
            {approval.status === "allowed" ? (
              <>
                <Check className="size-3 text-success" />
                <span className="text-foreground-subtle">Allowed for this run</span>
              </>
            ) : (
              <>
                <X className="size-3 text-destructive" />
                <span className="text-foreground-subtle">Denied</span>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
