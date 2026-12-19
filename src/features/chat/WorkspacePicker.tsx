import { Folder, FolderOpen, LoaderCircle } from "lucide-react"
import { useState } from "react"
import { useVulcanStore } from "../../lib/store/useVulcanStore"
import { cn } from "../../lib/utils"
import { workspaceChoices } from "./workspaceChoices"

/**
 * Workspace folder selector for the new-chat hero and the offline/no-task
 * screen. Folder selection lives only here; the sidebar footer stays a plain
 * brand/settings row. All entries come from real store workspaces or the
 * active engine folder.
 */
export function WorkspacePicker({ className }: { className?: string }) {
  const workspaces = useVulcanStore((state) => state.workspaces)
  const workspacePath = useVulcanStore((state) => state.workspacePath)
  const engineBusy = useVulcanStore((state) => state.engineBusy)
  const openWorkspace = useVulcanStore((state) => state.openWorkspace)
  const bootstrapEngine = useVulcanStore((state) => state.bootstrapEngine)
  const [pendingPath, setPendingPath] = useState<string | null>(null)

  const choices = workspaceChoices(workspaces, workspacePath)
  const current = choices.find((choice) => choice.current)
  const recent = choices.filter((choice) => !choice.current)
  const busy = engineBusy || pendingPath !== null

  async function chooseRecent(path: string) {
    if (busy) return
    setPendingPath(path)
    try {
      await bootstrapEngine(path)
    } finally {
      setPendingPath(null)
    }
  }

  return (
    <div
      className={cn(
        "w-full max-w-md rounded-xl border border-border/70 bg-surface p-3 text-left shadow-xs",
        className,
      )}
    >
      <div className="flex min-w-0 items-center gap-3">
        <span className="grid size-9 shrink-0 place-items-center rounded-lg border border-border/70 bg-background text-foreground-subtle">
          <Folder className="size-4" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="text-ui-xs font-medium text-foreground-subtlest">
            Workspace folder
          </div>
          <div
            className="truncate text-ui-base font-medium text-foreground"
            title={current?.name ?? "No folder selected"}
          >
            {current?.name ?? "No folder selected"}
          </div>
          <div
            className="break-all font-mono text-ui-xs text-foreground-subtle"
            title={current?.path ?? undefined}
          >
            {current?.path ?? "Choose a folder for this task"}
          </div>
        </div>
        <button
          type="button"
          onClick={() => void openWorkspace()}
          disabled={busy}
          aria-label="Choose workspace folder"
          className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border border-border bg-background px-2.5 text-ui-sm font-medium text-foreground transition-colors hover:border-border-strong hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-border-focused disabled:pointer-events-none disabled:opacity-50"
        >
          {engineBusy && pendingPath === null ? (
            <LoaderCircle className="size-3.5 animate-spin" aria-hidden="true" />
          ) : (
            <FolderOpen className="size-3.5" aria-hidden="true" />
          )}
          Choose folder…
        </button>
      </div>

      {recent.length > 0 ? (
        <div className="mt-3 border-t border-border/60 pt-2.5">
          <div className="px-1 pb-1 text-ui-xs font-medium text-foreground-subtlest">
            Recent folders
          </div>
          <div className="flex flex-col gap-0.5">
            {recent.map((choice) => {
              const pending = pendingPath === choice.path
              return (
                <button
                  key={choice.id}
                  type="button"
                  disabled={busy}
                  onClick={() => void chooseRecent(choice.path)}
                  title={choice.path}
                  aria-label={`Switch to workspace ${choice.name} (${choice.path})`}
                  className="flex min-w-0 items-center gap-2 rounded-lg px-1.5 py-1.5 text-left transition-colors hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-border-focused disabled:pointer-events-none disabled:opacity-55"
                >
                  {pending ? (
                    <LoaderCircle
                      className="size-3.5 shrink-0 animate-spin text-foreground-subtle"
                      aria-hidden="true"
                    />
                  ) : (
                    <Folder
                      className="size-3.5 shrink-0 text-foreground-subtle"
                      aria-hidden="true"
                    />
                  )}
                  <span className="max-w-32 shrink-0 truncate text-ui-sm text-foreground">
                    {choice.name}
                  </span>
                  <span className="min-w-0 flex-1 truncate text-right font-mono text-ui-xs text-foreground-subtlest">
                    {choice.path}
                  </span>
                </button>
              )
            })}
          </div>
        </div>
      ) : null}
    </div>
  )
}
