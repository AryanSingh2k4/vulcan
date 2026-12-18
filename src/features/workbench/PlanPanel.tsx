import { Check, Circle, LoaderCircle, Sparkles, Target } from "lucide-react"
import { StatusDot } from "../../components/ui/status-dot"
import type { PlanStep } from "../../lib/data/types"
import { cn } from "../../lib/utils"
import { planProgress } from "./planLogic"

interface PlanPanelProps {
  goal?: string
  progress: number
  steps: PlanStep[]
}

const statusLabels: Record<PlanStep["status"], string> = {
  done: "Done",
  running: "In progress",
  pending: "Pending",
}

function StepIcon({ status }: { status: PlanStep["status"] }) {
  if (status === "done") {
    return (
      <span className="flex size-5 items-center justify-center rounded-full border border-success/25 bg-success-soft text-success">
        <Check aria-hidden="true" className="size-3" strokeWidth={2.5} />
      </span>
    )
  }

  if (status === "running") {
    return (
      <span className="flex size-5 items-center justify-center rounded-full border border-border bg-surface text-foreground">
        <LoaderCircle aria-hidden="true" className="size-3.5 animate-spin motion-reduce:animate-none" />
      </span>
    )
  }

  return (
    <span className="flex size-5 items-center justify-center rounded-full border border-border bg-panel text-foreground-subtlest">
      <Circle aria-hidden="true" className="size-2.5" strokeWidth={2} />
    </span>
  )
}

export function PlanPanel({ goal, progress, steps }: PlanPanelProps) {
  const { completed, total, percent } = planProgress(steps, progress)
  const stepLabel = `${total} ${total === 1 ? "step" : "steps"}`

  return (
    <div className="flex h-full flex-col">
      <div className="shrink-0 border-b border-border px-4 py-3.5">
        <div className="flex items-center gap-1.5 text-ui-2xs font-medium uppercase tracking-wider text-foreground-subtlest">
          <Target aria-hidden="true" className="size-3" />
          Goal
        </div>
        <p className="mt-2 text-ui-caption leading-relaxed text-foreground text-pretty">
          {goal?.trim() || "No goal has been recorded for this task yet."}
        </p>

        <div className="mt-3 flex items-baseline justify-between gap-3">
          <span className="text-ui-xs text-foreground-subtle">
            {total > 0 ? `Plan progress · ${completed}/${total}` : "Plan"}
          </span>
          <span className="font-mono text-ui-xs tabular-nums text-foreground-subtle">
            {total > 0 ? `${percent}%` : "Not started"}
          </span>
        </div>
        <div
          role="progressbar"
          aria-label="Plan progress"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={percent}
          aria-valuetext={total > 0 ? `${completed} of ${total} steps done` : undefined}
          className="mt-1.5 h-1 overflow-hidden rounded-full bg-surface"
        >
          <div
            className="h-full rounded-full bg-brand transition-[width] duration-300"
            style={{ width: `${percent}%` }}
          />
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
        {steps.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center gap-2 px-4 text-center">
            <span className="flex size-9 items-center justify-center rounded-xl border border-border bg-surface text-foreground-subtlest">
              <Sparkles aria-hidden="true" className="size-4" />
            </span>
            <p className="text-ui-caption text-foreground-subtle">No plan yet</p>
            <p className="text-ui-xs leading-relaxed text-foreground-subtlest">
              The agent&rsquo;s plan will appear here once work begins.
            </p>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between gap-3 pb-3">
              <h2 className="text-ui-2xs font-medium uppercase tracking-wider text-foreground-subtlest">
                Execution plan
              </h2>
              <span className="rounded border border-border bg-tag px-1.5 py-0.5 font-mono text-ui-2xs leading-none text-foreground-subtle">
                {stepLabel}
              </span>
            </div>

            <ol aria-label="Execution plan">
              {steps.map((step, index) => {
                const running = step.status === "running"
                const done = step.status === "done"
                const isLast = index === steps.length - 1

                return (
                  <li key={step.id} className="relative flex gap-2.5 pb-3 last:pb-0">
                    {!isLast ? (
                      <span
                        aria-hidden="true"
                        className={cn(
                          "absolute bottom-0 left-[9.5px] top-5 w-px",
                          done ? "bg-success/25" : "bg-border",
                        )}
                      />
                    ) : null}

                    <div className="relative z-10 mt-0.5 shrink-0">
                      <StepIcon status={step.status} />
                    </div>

                    <div
                      className={cn(
                        "min-w-0 flex-1 rounded-lg border border-transparent px-2 py-1.5 -mt-1.5 -mr-2",
                        running && "border-border bg-surface",
                      )}
                    >
                      <p
                        className={cn(
                          "text-ui-caption leading-snug",
                          running
                            ? "font-medium text-foreground"
                            : done
                              ? "text-foreground-subtlest line-through"
                              : "text-foreground-subtle",
                        )}
                      >
                        {step.title}
                      </p>
                      <span className="sr-only">{statusLabels[step.status]}. </span>
                      {step.detail ? (
                        <p className="mt-0.5 text-ui-xs leading-relaxed text-foreground-subtlest">
                          {step.detail}
                        </p>
                      ) : null}
                      {running ? (
                        <p className="mt-1.5 flex items-center gap-1.5 text-ui-2xs font-medium text-brand">
                          <StatusDot tone="brand" pulse />
                          Agent working
                        </p>
                      ) : null}
                    </div>
                  </li>
                )
              })}
            </ol>
          </>
        )}
      </div>
    </div>
  )
}
