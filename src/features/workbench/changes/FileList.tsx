import { useState } from "react"
import { Check, Undo2 } from "lucide-react"
import { Button } from "../../../components/ui/button"
import type { DiffFile } from "../../../lib/data/types"
import { useVulcanStore } from "../../../lib/store/useVulcanStore"
import { cn } from "../../../lib/utils"
import { STATUS_LABEL, STATUS_LETTER, STATUS_TONE } from "./reviewHelpers"

interface FileListProps {
  taskId: string
  files: DiffFile[]
  activePath: string | undefined
  onSelect: (path: string) => void
  selection: Record<string, boolean>
  onToggle: (path: string, checked: boolean) => void
  className?: string
}

export function FileList({
  taskId,
  files,
  activePath,
  onSelect,
  selection,
  onToggle,
  className,
}: FileListProps) {
  const [confirmPath, setConfirmPath] = useState<string | null>(null)
  const revertFile = useVulcanStore((state) => state.revertFile)
  const reviewBusy = useVulcanStore((state) => state.reviewBusy)

  async function confirmRevert(path: string) {
    await revertFile(taskId, path)
    setConfirmPath((current) => (current === path ? null : current))
  }

  return (
    <ul className={cn("space-y-0.5 p-1.5", className)}>
      {files.map((file) => {
        const isActive = activePath === file.path
        const selected = selection[file.path] !== false
        const confirming = confirmPath === file.path

        return (
          <li
            key={file.path}
            className={cn(
              "min-w-0 rounded-md border transition-colors",
              isActive
                ? "border-border bg-surface"
                : "border-transparent hover:bg-surface/50",
            )}
          >
            <div className="flex min-w-0 items-center gap-1.5 px-1.5 py-1">
              <label
                className="relative flex shrink-0 cursor-pointer items-center"
                title={selected ? "Include in commit" : "Exclude from commit"}
              >
                <input
                  type="checkbox"
                  className="peer sr-only"
                  checked={selected}
                  onChange={(event) => onToggle(file.path, event.target.checked)}
                  aria-label={`Include ${file.path} in commit`}
                />
                <span
                  aria-hidden="true"
                  className={cn(
                    "flex size-4 items-center justify-center rounded border transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-input-border-focused",
                    selected
                      ? "border-brand bg-brand text-foreground-inverse"
                      : "border-border-strong bg-transparent text-transparent hover:border-foreground-subtlest",
                  )}
                >
                  <Check className="size-3" strokeWidth={3} />
                </span>
              </label>

              <button
                type="button"
                aria-pressed={isActive}
                aria-label={`${STATUS_LABEL[file.status]} ${file.path}, ${file.additions} additions, ${file.deletions} deletions`}
                title={file.path}
                onClick={() => onSelect(file.path)}
                className="flex min-w-0 flex-1 items-center gap-1.5 rounded-md px-1 py-0.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-border-focused"
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    "flex size-4 shrink-0 items-center justify-center rounded font-mono text-ui-sm font-semibold leading-none",
                    STATUS_TONE[file.status],
                  )}
                >
                  {STATUS_LETTER[file.status]}
                </span>
                <span
                  className={cn(
                    "min-w-0 flex-1 truncate font-mono text-ui-sm transition-colors",
                    isActive ? "text-foreground" : "text-foreground-subtle",
                  )}
                >
                  {file.path}
                </span>
              </button>

              <span className="flex shrink-0 items-center gap-1.5 font-mono text-ui-sm tabular-nums">
                <span className={file.additions ? "text-diff-added" : "text-foreground-subtlest"}>
                  +{file.additions}
                </span>
                <span className={file.deletions ? "text-diff-removed" : "text-foreground-subtlest"}>
                  −{file.deletions}
                </span>
              </span>

              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={reviewBusy}
                aria-label={`Revert ${file.path}`}
                aria-expanded={confirming}
                onClick={() => setConfirmPath((current) => (current === file.path ? null : file.path))}
                className="h-6 shrink-0 px-1.5 text-ui-sm text-foreground-subtle hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-border-focused"
              >
                <Undo2 aria-hidden="true" className="size-3.5" />
                Revert
              </Button>
            </div>

            {confirming ? (
              <div className="flex flex-wrap items-center gap-1.5 border-t border-border-subtle px-2 py-1.5">
                <span className="min-w-0 flex-1 text-ui-sm text-foreground-subtle">
                  Discard changes to this file?
                </span>
                <Button
                  type="button"
                  variant="danger-ghost"
                  size="sm"
                  disabled={reviewBusy}
                  onClick={() => void confirmRevert(file.path)}
                  className="h-6 px-2 text-ui-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-border-focused"
                >
                  Confirm revert
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={reviewBusy}
                  onClick={() => setConfirmPath(null)}
                  className="h-6 px-2 text-ui-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-border-focused"
                >
                  Cancel
                </Button>
              </div>
            ) : null}
          </li>
        )
      })}
    </ul>
  )
}
