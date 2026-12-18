import { ChevronsUpDown, Circle, ListTodo, LoaderCircle } from "lucide-react"
import { useId, useState } from "react"
import type { PlanStep } from "../../lib/data/types"
import { cn } from "../../lib/utils"
import { activePlanStep, shouldShowInlinePlan } from "./chatLogic"

/**
 * Compact inline plan card shown above the composer while the agent's plan
 * has unfinished steps. Mirrors ZCode's TodoPanel: collapsed shows the active
 * step, expanded lists the remaining steps, and the card hides once all steps
 * are done (the side-pane Plan tab keeps showing the completed plan).
 */
export function TodoPanel({ steps, running }: { steps: PlanStep[]; running: boolean }) {
  const [open, setOpen] = useState(false)
  const contentId = useId()

  if (!shouldShowInlinePlan(steps)) return null

  const total = steps.length
  const completed = steps.filter((step) => step.status === "done").length
  const visibleSteps = steps.filter((step) => step.status !== "done")
  const activeStep = activePlanStep(steps)
  const showSpinner = running && !open

  return (
    <section
      aria-label="Agent plan"
      className="overflow-hidden rounded-xl border border-popover-border bg-popover shadow-(--shadow-status-panel)"
    >
      <button
        type="button"
        aria-expanded={open}
        aria-controls={contentId}
        onClick={() => setOpen((current) => !current)}
        className="flex w-full items-center gap-2 px-3 py-2 text-left transition-colors hover:bg-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-input-border-focused"
      >
        {showSpinner ? (
          <LoaderCircle
            className="size-4 shrink-0 animate-spin motion-reduce:animate-none text-foreground"
            aria-hidden="true"
          />
        ) : (
          <ListTodo
            className="size-4 shrink-0 text-foreground-subtle"
            aria-hidden="true"
          />
        )}
        <span className="min-w-0 flex-1 truncate text-ui-sm font-medium text-foreground">
          {open ? "Todos" : (activeStep?.title ?? "Agent plan")}
        </span>
        <span className="shrink-0 font-mono text-ui-xs tabular-nums text-foreground-subtle">
          {completed}/{total}
        </span>
        <ChevronsUpDown
          className="size-4 shrink-0 text-foreground-subtle"
          aria-hidden="true"
        />
      </button>

      {open ? (
        <div id={contentId} className="border-t border-border/60 p-1">
          <ul className="flex max-h-56 flex-col overflow-y-auto">
            {visibleSteps.map((step) => {
              const stepRunning = step.status === "running"
              return (
                <li
                  key={step.id}
                  className="flex items-start gap-2.5 rounded-lg px-2 py-1.5"
                >
                  {stepRunning ? (
                    running ? (
                      <LoaderCircle
                        className="mt-0.5 size-3.5 shrink-0 animate-spin motion-reduce:animate-none text-foreground"
                        aria-hidden="true"
                      />
                    ) : (
                      <Circle
                        className="mt-0.5 size-3.5 shrink-0 text-foreground"
                        aria-hidden="true"
                      />
                    )
                  ) : (
                    <Circle
                      className="mt-0.5 size-3.5 shrink-0 text-foreground-subtlest"
                      aria-hidden="true"
                    />
                  )}
                  <span
                    className={cn(
                      "min-w-0 flex-1 break-words text-ui-sm leading-5",
                      stepRunning ? "text-foreground" : "text-foreground-subtle",
                    )}
                  >
                    {step.title}
                  </span>
                  <span className="sr-only">
                    {stepRunning ? "In progress" : "Pending"}
                  </span>
                </li>
              )
            })}
          </ul>
        </div>
      ) : null}
    </section>
  )
}
