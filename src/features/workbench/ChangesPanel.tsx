import { useState } from "react"
import { Check, CornerDownRight, FileDiff, Inbox } from "lucide-react"
import { Badge } from "../../components/ui/badge"
import { Button } from "../../components/ui/button"
import type { DiffFile } from "../../lib/data/types"
import { cn } from "../../lib/utils"
import { DiffView } from "./DiffView"

interface ChangesPanelProps {
  files: DiffFile[]
}

type Review = "accepted" | "changes"

const statusLetter: Record<DiffFile["status"], string> = {
  modified: "M",
  added: "A",
  deleted: "D",
  renamed: "R",
}

const statusLabel: Record<DiffFile["status"], string> = {
  modified: "Modified",
  added: "Added",
  deleted: "Deleted",
  renamed: "Renamed",
}

const statusTone: Record<DiffFile["status"], string> = {
  modified: "text-warning",
  added: "text-success",
  deleted: "text-destructive",
  renamed: "text-info",
}

export function ChangesPanel({ files }: ChangesPanelProps) {
  const [selectedPath, setSelectedPath] = useState<string | null>(null)
  const [reviews, setReviews] = useState<Record<string, Review>>({})

  const active = files.find((file) => file.path === selectedPath) ?? files[0]
  const review = active ? reviews[active.path] : undefined
  const additions = files.reduce((total, file) => total + file.additions, 0)
  const deletions = files.reduce((total, file) => total + file.deletions, 0)

  function reviewFile(path: string, next: Review) {
    setReviews((previous) => ({ ...previous, [path]: next }))
  }

  if (files.length === 0) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-2 px-6 text-center">
        <span className="flex size-9 items-center justify-center rounded-xl border border-border bg-surface text-foreground-subtlest">
          <Inbox aria-hidden="true" className="size-4" />
        </span>
        <p className="text-ui-caption text-foreground-subtle">No changes yet</p>
        <p className="text-ui-xs leading-relaxed text-foreground-subtlest">
          Files the agent edits will show up here with their diff.
        </p>
      </div>
    )
  }

  return (
    <div className="flex h-full flex-col">
      <div className="shrink-0 border-b border-border px-4 py-3">
        <div className="flex items-center justify-between gap-3">
          <h2 className="flex items-center gap-1.5 text-ui-2xs font-medium uppercase tracking-wider text-foreground-subtlest">
            <FileDiff aria-hidden="true" className="size-3" />
            Changed files
          </h2>
          <span className="font-mono text-ui-2xs tabular-nums text-foreground-subtlest">
            {files.length} {files.length === 1 ? "file" : "files"}
          </span>
        </div>
        <div className="mt-1.5 flex items-baseline gap-2.5 text-ui-xs">
          <span className="font-mono tabular-nums text-diff-added">+{additions}</span>
          <span className="font-mono tabular-nums text-diff-removed">−{deletions}</span>
          <span aria-hidden="true" className="text-foreground-subtlest">
            ·
          </span>
          <span className="text-foreground-subtle">Working tree</span>
        </div>
      </div>

      <div className="max-h-52 shrink-0 overflow-y-auto border-b border-border p-1.5">
        <ul className="space-y-0.5">
          {files.map((file) => {
            const isActive = active?.path === file.path

            return (
              <li key={file.path}>
                <button
                  type="button"
                  aria-pressed={isActive}
                  aria-label={`${statusLabel[file.status]} ${file.path}, ${file.additions} additions, ${file.deletions} deletions`}
                  onClick={() => setSelectedPath(file.path)}
                  className={cn(
                    "flex w-full items-center gap-2 rounded-md border px-2 py-1.5 text-left transition-colors",
                    isActive
                      ? "border-border bg-surface text-foreground"
                      : "border-transparent text-foreground-subtle hover:bg-surface/50 hover:text-foreground",
                  )}
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      "flex size-4 shrink-0 items-center justify-center rounded font-mono text-ui-2xs font-semibold leading-none",
                      statusTone[file.status],
                    )}
                  >
                    {statusLetter[file.status]}
                  </span>
                  <span className="min-w-0 flex-1 truncate font-mono text-ui-xs" title={file.path}>
                    {file.path}
                  </span>
                  <span className="flex shrink-0 items-center gap-1.5 font-mono text-ui-2xs tabular-nums">
                    <span className={file.additions ? "text-diff-added" : "text-foreground-subtlest"}>
                      +{file.additions}
                    </span>
                    <span className={file.deletions ? "text-diff-removed" : "text-foreground-subtlest"}>
                      −{file.deletions}
                    </span>
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      </div>

      {active ? (
        <>
          <div className="flex min-h-0 flex-1 flex-col">
            <div className="flex h-9 shrink-0 items-center gap-2 border-b border-border-subtle px-3">
              <FileDiff aria-hidden="true" className="size-3.5 shrink-0 text-foreground-subtlest" />
              <span
                className="min-w-0 flex-1 truncate font-mono text-ui-xs text-foreground-subtle"
                title={active.path}
              >
                {active.path}
              </span>
              {review ? (
                <Badge
                  variant={review === "accepted" ? "success" : "warning"}
                  size="sm"
                  className="shrink-0"
                >
                  {review === "accepted" ? "Accepted" : "Changes requested"}
                </Badge>
              ) : null}
            </div>
            <DiffView file={active} className="min-h-0 flex-1" />
          </div>

          <div className="shrink-0 border-t border-border px-3 py-2.5">
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                className="flex-1"
                onClick={() => reviewFile(active.path, "accepted")}
              >
                <Check aria-hidden="true" className="size-3.5 text-success" />
                Accept file
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="flex-1 text-foreground-subtle"
                onClick={() => reviewFile(active.path, "changes")}
              >
                <CornerDownRight aria-hidden="true" className="size-3.5" />
                Request changes
              </Button>
            </div>
            <p className="mt-1.5 text-center text-ui-2xs text-foreground-subtlest">
              Visual review only · no files are written.
            </p>
          </div>
        </>
      ) : null}
    </div>
  )
}
