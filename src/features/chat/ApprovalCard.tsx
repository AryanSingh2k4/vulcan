import { Check, ChevronRight, FilePenLine, ShieldAlert, X } from "lucide-react"
import type { Approval } from "../../lib/data/types"
import { useVulcanStore } from "../../lib/store/useVulcanStore"

const RISK_COPY: Record<Approval["risk"], string> = {
  low: "Low risk. Review the change before it runs.",
  medium: "Vulcan wants to modify the workspace. Review the change before it runs.",
  high: "This change touches sensitive files. Review it carefully before it runs.",
}

/**
 * Inline approval request. Compact card in the assistant flow:
 * header, title, file chip, then the three decisions.
 */
export function ApprovalCard({ approval, taskId }: { approval: Approval; taskId: string }) {
  const approve = useVulcanStore((state) => state.approveApproval)
  const deny = useVulcanStore((state) => state.denyApproval)
  const setWorkbenchTab = useVulcanStore((state) => state.setWorkbenchTab)
  const pending = approval.status === "pending"

  return (
    <section
      aria-label="Approval required"
      className="rounded-xl border border-border bg-card p-3"
    >
      <div className="flex items-center gap-2 text-ui-xs font-medium uppercase tracking-wide text-foreground-subtlest">
        <ShieldAlert className="size-3.5 shrink-0" aria-hidden="true" />
        <span>Approval required</span>
        <span aria-hidden="true">·</span>
        <span className="capitalize">{approval.risk} risk</span>
      </div>

      <div className="mt-2 text-ui-base font-medium text-foreground">{approval.title}</div>
      <p className="mt-1 text-ui-sm text-foreground-subtle">{RISK_COPY[approval.risk]}</p>

      <button
        type="button"
        onClick={() => setWorkbenchTab("changes")}
        aria-label={`Review ${approval.target} in Changes`}
        className="mt-2 flex w-full items-center gap-2 rounded-lg border border-border bg-surface px-2 py-1.5 text-left font-mono text-ui-sm transition-colors hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-border-focused"
      >
        <FilePenLine className="size-3.5 shrink-0 text-foreground-subtlest" aria-hidden="true" />
        <span className="min-w-0 flex-1 truncate text-foreground-subtle">{approval.target}</span>
        {approval.additions !== undefined && (
          <span className="shrink-0 text-ui-xs tabular-nums text-diff-added">
            +{approval.additions}
          </span>
        )}
        {approval.deletions !== undefined && (
          <span className="shrink-0 text-ui-xs tabular-nums text-diff-removed">
            -{approval.deletions}
          </span>
        )}
        <ChevronRight className="size-3.5 shrink-0 text-foreground-subtlest" aria-hidden="true" />
      </button>

      {pending ? (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => approve(taskId, approval.id)}
            className="h-7 rounded-lg bg-primary px-3 text-ui-base font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-border-focused"
          >
            Allow once
          </button>
          <button
            type="button"
            onClick={() => approve(taskId, approval.id)}
            className="h-7 rounded-lg border border-border px-3 text-ui-base font-medium text-foreground transition-colors hover:bg-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-border-focused"
          >
            Allow for session
          </button>
          <button
            type="button"
            onClick={() => deny(taskId, approval.id)}
            className="h-7 rounded-lg px-2 text-ui-base text-foreground-subtle transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-border-focused"
          >
            Deny
          </button>
        </div>
      ) : (
        <div className="mt-3 flex items-center gap-1.5 text-ui-sm">
          {approval.status === "allowed" ? (
            <>
              <Check className="size-3.5 text-success" aria-hidden="true" />
              <span className="text-foreground-subtle">Allowed for this run</span>
            </>
          ) : (
            <>
              <X className="size-3.5 text-destructive" aria-hidden="true" />
              <span className="text-foreground-subtle">Denied</span>
            </>
          )}
        </div>
      )}
    </section>
  )
}
