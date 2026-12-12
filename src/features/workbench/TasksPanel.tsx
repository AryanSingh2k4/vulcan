import { useId, useRef, useState } from "react"
import type { FormEvent } from "react"
import { Check, ListTodo, Plus } from "lucide-react"
import { Button } from "../../components/ui/button"
import { StatusDot } from "../../components/ui/status-dot"
import type { PlanStep } from "../../lib/data/types"
import { cn } from "../../lib/utils"

interface TasksPanelProps {
  steps: PlanStep[]
}

interface LocalTask {
  id: string
  title: string
  done: boolean
}

export function TasksPanel({ steps }: TasksPanelProps) {
  const inputId = useId()
  const noteId = `${inputId}-note`
  const nextLocalId = useRef(0)
  const [draft, setDraft] = useState("")
  const [localTasks, setLocalTasks] = useState<LocalTask[]>([])
  const [overrides, setOverrides] = useState<Record<string, boolean>>({})

  const items = [
    ...steps.map((step) => ({
      id: step.id,
      title: step.title,
      detail: step.detail,
      running: step.status === "running",
      checked: overrides[step.id] ?? step.status === "done",
      local: false,
    })),
    ...localTasks.map((task) => ({
      id: task.id,
      title: task.title,
      detail: undefined,
      running: false,
      checked: overrides[task.id] ?? task.done,
      local: true,
    })),
  ]

  const doneCount = items.filter((item) => item.checked).length
  const remaining = items.length - doneCount

  function toggleItem(id: string, checked: boolean) {
    setOverrides((previous) => ({ ...previous, [id]: checked }))
  }

  function handleAdd(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const title = draft.trim()
    if (!title) return

    nextLocalId.current += 1
    setLocalTasks((previous) => [
      ...previous,
      { id: `local-task-${nextLocalId.current}`, title, done: false },
    ])
    setDraft("")
  }

  return (
    <div className="flex h-full flex-col">
      <div className="shrink-0 border-b border-border px-4 py-3.5">
        <div className="flex items-center justify-between gap-3">
          <h2 className="flex items-center gap-1.5 text-ui-2xs font-medium uppercase tracking-wider text-foreground-subtlest">
            <ListTodo aria-hidden="true" className="size-3" />
            Checklist
          </h2>
          <span className="font-mono text-ui-xs tabular-nums text-foreground-subtle">
            {doneCount}/{items.length}
          </span>
        </div>
        <p className="mt-1 text-ui-xs text-foreground-subtlest">
          {remaining === 0 ? "All clear." : `${remaining} open`} · plan steps plus your own.
        </p>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto p-2">
        {items.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center gap-2 px-4 text-center">
            <span className="flex size-9 items-center justify-center rounded-xl border border-border bg-surface text-foreground-subtlest">
              <ListTodo aria-hidden="true" className="size-4" />
            </span>
            <p className="text-ui-caption text-foreground-subtle">Nothing to check off</p>
            <p className="text-ui-xs leading-relaxed text-foreground-subtlest">
              Tasks appear here as the agent lays out its plan.
            </p>
          </div>
        ) : (
          <ul className="space-y-0.5">
            {items.map((item) => (
              <li key={item.id}>
                <label className="group flex cursor-pointer items-start gap-2.5 rounded-lg px-2 py-2 transition-colors hover:bg-surface/60">
                  <input
                    type="checkbox"
                    className="peer sr-only"
                    checked={item.checked}
                    onChange={(event) => toggleItem(item.id, event.target.checked)}
                    aria-label={`Mark ${item.title} as ${item.checked ? "incomplete" : "complete"}`}
                  />
                  <span
                    aria-hidden="true"
                    className={cn(
                      "mt-0.5 flex size-4 shrink-0 items-center justify-center rounded border transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-brand/50",
                      item.checked
                        ? "border-brand bg-brand text-foreground-inverse"
                        : "border-border-strong bg-transparent text-transparent group-hover:border-foreground-subtlest",
                    )}
                  >
                    <Check className="size-3" strokeWidth={3} />
                  </span>

                  <span className="min-w-0 flex-1">
                    <span
                      className={cn(
                        "block text-ui-caption leading-snug transition-colors",
                        item.checked ? "text-foreground-subtle" : "text-foreground",
                      )}
                    >
                      {item.title}
                    </span>
                    {item.running || item.detail || item.local ? (
                      <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-ui-2xs">
                        {item.running ? (
                          <span className="flex items-center gap-1.5 font-medium text-brand">
                            <StatusDot tone="brand" pulse />
                            Running
                          </span>
                        ) : null}
                        {item.detail ? (
                          <span className="truncate text-foreground-subtlest">{item.detail}</span>
                        ) : null}
                        {item.local ? (
                          <span className="text-foreground-subtlest">local</span>
                        ) : null}
                      </span>
                    ) : null}
                  </span>
                </label>
              </li>
            ))}
          </ul>
        )}
      </div>

      <form onSubmit={handleAdd} className="shrink-0 border-t border-border p-3">
        <label htmlFor={inputId} className="sr-only">
          Add task
        </label>
        <div className="flex items-center gap-1.5 rounded-lg border border-border bg-background py-1 pl-2 pr-1 transition-colors focus-within:border-brand/50 focus-within:ring-1 focus-within:ring-brand/20">
          <Plus aria-hidden="true" className="size-3.5 shrink-0 text-foreground-subtlest" />
          <input
            id={inputId}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder="Add task…"
            autoComplete="off"
            aria-describedby={noteId}
            className="h-7 min-w-0 flex-1 bg-transparent text-ui-sm text-foreground outline-none placeholder:text-foreground-subtlest focus-visible:outline-none"
          />
          <Button
            type="submit"
            variant="ghost"
            size="xs"
            disabled={!draft.trim()}
            className="shrink-0 text-foreground-subtle"
          >
            Add
          </Button>
        </div>
        <p id={noteId} className="mt-1.5 text-ui-2xs text-foreground-subtlest">
          Added tasks stay local to this session.
        </p>
      </form>
    </div>
  )
}
