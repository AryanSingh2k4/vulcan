import { Check, Circle, ListTodo, LoaderCircle } from "lucide-react"
import type { PlanStep } from "../../lib/data/types"
import { cn } from "../../lib/utils"
import { planProgress } from "./planLogic"

interface TasksPanelProps {
  steps: PlanStep[]
}

/**
 * Read-only checklist derived from the agent's real plan/todo steps. There
 * are no local task overrides or fabricated tasks here: the engine's plan
 * tool is the single source of truth.
 */
export function TasksPanel({ steps }: TasksPanelProps) {
  const { completed, total, percent } = planProgress(steps)
  const remaining = total - completed

  return (
    <div className="flex h-full flex-col">
      <div className="shrink-0 border-b border-border px-4 py-3.5">
        <div className="flex items-center justify-between gap-3">
          <h2 className="flex items-center gap-1.5 text-ui-2xs font-medium uppercase tracking-wider text-foreground-subtlest">
            <ListTodo aria-hidden="true" className="size-3" />
            Agent tasks
          </h2>
          <span className="font-mono text-ui-xs tabular-nums text-foreground-subtle">
            {completed}/{total}
          </span>
        </div>
        <p className="mt-1 text-ui-xs text-foreground-subtlest">
          {total === 0
            ? "No plan steps yet."
            : remaining === 0
              ? "All plan steps complete."
              : `${remaining} ${remaining === 1 ? "step" : "steps"} remaining`}
        </p>
        {total > 0 ? (
          <div
            role="progressbar"
            aria-label="Agent task progress"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={percent}
            aria-valuetext={`${completed} of ${total} steps done`}
            className="mt-2 h-1 overflow-hidden rounded-full bg-surface"
          >
            <div
              className="h-full rounded-full bg-brand transition-[width] duration-300"
              style={{ width: `${percent}%` }}
            />
          </div>
        ) : null}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto p-2">
        {steps.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center gap-2 px-4 text-center">
            <span className="flex size-9 items-center justify-center rounded-xl border border-border bg-surface text-foreground-subtlest">
              <ListTodo aria-hidden="true" className="size-4" />
            </span>
            <p className="text-ui-caption text-foreground-subtle">No tasks yet</p>
            <p className="text-ui-xs leading-relaxed text-foreground-subtlest">
              When the agent writes a plan or todo list, its tasks appear here.
            </p>
          </div>
        ) : (
          <ul className="space-y-0.5" aria-label="Agent plan tasks">
            {steps.map((step) => {
              const isDone = step.status === "done"
              const isRunning = step.status === "running"
              return (
                <li key={step.id} className="flex items-start gap-2.5 rounded-lg px-2 py-2">
                  <span
                    className="mt-0.5 flex size-4 shrink-0 items-center justify-center"
                    aria-hidden="true"
                  >
                    {isDone ? (
                      <span className="flex size-4 items-center justify-center rounded border border-brand bg-brand text-foreground-inverse">
                        <Check className="size-3" strokeWidth={3} />
                      </span>
                    ) : isRunning ? (
                      <LoaderCircle className="size-3.5 animate-spin motion-reduce:animate-none text-foreground" />
                    ) : (
                      <Circle className="size-3.5 text-foreground-subtlest" />
                    )}
                  </span>

                  <span className="min-w-0 flex-1">
                    <span
                      className={cn(
                        "block text-ui-caption leading-snug",
                        isDone
                          ? "text-foreground-subtlest line-through"
                          : isRunning
                            ? "font-medium text-foreground"
                            : "text-foreground",
                      )}
                    >
                      {step.title}
                    </span>
                    {step.detail ? (
                      <span className="mt-0.5 block break-words text-ui-xs leading-relaxed text-foreground-subtlest">
                        {step.detail}
                      </span>
                    ) : null}
                    <span className="sr-only">
                      {isDone ? "Done" : isRunning ? "In progress" : "Pending"}
                    </span>
                  </span>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </div>
  )
}
