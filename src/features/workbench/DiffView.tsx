import { FileDiff } from "lucide-react"
import type { DiffFile, DiffLine } from "../../lib/data/types"
import { cn } from "../../lib/utils"

interface DiffViewProps {
  file: DiffFile
  className?: string
}

const rowTone: Record<Exclude<DiffLine["type"], "hunk">, string> = {
  add: "border-l-diff-added/70 bg-diff-added-soft/70",
  remove: "border-l-diff-removed/70 bg-diff-removed-soft/70",
  context: "border-l-transparent",
}

const numberTone: Record<Exclude<DiffLine["type"], "hunk">, string> = {
  add: "text-diff-added/80",
  remove: "text-diff-removed/80",
  context: "text-foreground-subtlest/70",
}

const signTone: Record<Exclude<DiffLine["type"], "hunk">, string> = {
  add: "text-diff-added",
  remove: "text-diff-removed",
  context: "text-foreground-subtlest",
}

const contentTone: Record<Exclude<DiffLine["type"], "hunk">, string> = {
  add: "text-foreground",
  remove: "text-foreground-subtle",
  context: "text-foreground-subtle",
}

function DiffRow({ line }: { line: DiffLine }) {
  if (line.type === "hunk") {
    return (
      <div className="mt-1 border-y border-border-subtle bg-surface/60 px-3 py-1 text-ui-xs text-info/80 first:mt-0">
        {line.content}
      </div>
    )
  }

  const sign = line.type === "add" ? "+" : line.type === "remove" ? "−" : " "
  const oldNumber = line.type === "add" ? "" : (line.oldNumber ?? "")
  const newNumber = line.type === "remove" ? "" : (line.newNumber ?? "")

  return (
    <div className={cn("flex border-l-2", rowTone[line.type])}>
      <span
        className={cn(
          "w-9 shrink-0 select-none border-r border-border-subtle px-1.5 text-right text-ui-2xs leading-5 tabular-nums",
          numberTone[line.type],
        )}
      >
        {oldNumber}
      </span>
      <span
        className={cn(
          "w-9 shrink-0 select-none border-r border-border-subtle px-1.5 text-right text-ui-2xs leading-5 tabular-nums",
          numberTone[line.type],
        )}
      >
        {newNumber}
      </span>
      <span
        aria-hidden="true"
        className={cn(
          "w-4 shrink-0 select-none text-center text-ui-2xs leading-5",
          signTone[line.type],
        )}
      >
        {sign}
      </span>
      <span className={cn("whitespace-pre px-2 leading-5", contentTone[line.type])}>
        {line.content || " "}
      </span>
    </div>
  )
}

export function DiffView({ file, className }: DiffViewProps) {
  return (
    <div
      role="region"
      aria-label={`Diff for ${file.path}`}
      className={cn("overflow-auto bg-background", className)}
    >
      {file.lines.length === 0 ? (
        <div className="flex min-h-full flex-col items-center justify-center gap-1.5 px-6 py-8 text-center">
          <FileDiff aria-hidden="true" className="size-4 text-foreground-subtlest" />
          <p className="text-ui-xs text-foreground-subtlest">No diff content</p>
        </div>
      ) : (
        <div className="min-w-max py-1 font-mono text-ui-sm leading-5">
          {file.lines.map((line, index) => (
            <DiffRow key={`${line.type}-${index}`} line={line} />
          ))}
        </div>
      )}
    </div>
  )
}
