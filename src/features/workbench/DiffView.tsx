import { Fragment, useEffect, useMemo, useState } from "react"
import { FileDiff, MessageSquare, MessageSquarePlus } from "lucide-react"
import { Button } from "../../components/ui/button"
import type { DiffFile, DiffLine } from "../../lib/data/types"
import type { ReviewComment } from "../../lib/db/types"
import { useVulcanStore } from "../../lib/store/useVulcanStore"
import { cn } from "../../lib/utils"
import { CommentCard } from "./changes/CommentCard"
import { CommentComposer } from "./changes/CommentComposer"
import { commentAnchorLine, partitionFileComments } from "./changes/reviewHelpers"

interface DiffViewProps {
  file: DiffFile
  className?: string
}

const EMPTY_COMMENTS: ReviewComment[] = []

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

const lineTypeLabel: Record<Exclude<DiffLine["type"], "hunk">, string> = {
  add: "Added",
  remove: "Removed",
  context: "Context",
}

function HunkRow({ line }: { line: DiffLine }) {
  return (
    <div className="mt-1 w-max min-w-full border-y border-border-subtle bg-surface/60 px-3 py-1 font-mono text-ui-sm text-info/80 first:mt-0">
      {line.content}
    </div>
  )
}

export function DiffView({ file, className }: DiffViewProps) {
  const taskId = useVulcanStore((state) => state.activeTaskId)
  const reviewComments = useVulcanStore((state) => state.reviewComments)
  const addReviewComment = useVulcanStore((state) => state.addReviewComment)
  const removeReviewComment = useVulcanStore((state) => state.removeReviewComment)
  const reviewBusy = useVulcanStore((state) => state.reviewBusy)

  const comments = reviewComments[taskId] ?? EMPTY_COMMENTS
  const { fileLevel, inline, unplaced } = useMemo(
    () => partitionFileComments(file, comments),
    [file, comments],
  )

  const [selected, setSelected] = useState<{ index: number; line: number } | null>(null)
  const [fileComposerOpen, setFileComposerOpen] = useState(false)

  useEffect(() => {
    setSelected(null)
    setFileComposerOpen(false)
  }, [file.path])

  function toggleLine(index: number, line: number) {
    setSelected((current) =>
      current && current.index === index ? null : { index, line },
    )
  }

  async function submitComment(body: string, line?: number) {
    if (!taskId) return
    await addReviewComment(taskId, file.path, body, line)
  }

  function deleteComment(commentId: string) {
    if (!taskId) return
    return removeReviewComment(taskId, commentId)
  }

  return (
    <div className={cn("flex min-h-0 flex-col overflow-hidden bg-background", className)}>
      <div className="flex h-9 shrink-0 items-center gap-2 border-b border-border-subtle px-3">
        <FileDiff aria-hidden="true" className="size-3.5 shrink-0 text-foreground-subtlest" />
        <span
          className="min-w-0 flex-1 truncate font-mono text-ui-sm text-foreground-subtle"
          title={file.path}
        >
          {file.path}
        </span>
        <Button
          type="button"
          variant={fileComposerOpen ? "secondary" : "ghost"}
          size="sm"
          aria-expanded={fileComposerOpen}
          onClick={() => setFileComposerOpen((open) => !open)}
          className="h-6 shrink-0 px-2 text-ui-sm text-foreground-subtle hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-border-focused"
        >
          <MessageSquarePlus aria-hidden="true" className="size-3.5" />
          Add file comment
        </Button>
      </div>

      <div
        role="region"
        aria-label={`Diff for ${file.path}`}
        className="min-h-0 flex-1 overflow-auto"
      >
        {fileComposerOpen ? (
          <div className="border-b border-border-subtle bg-surface/40 px-3 py-2">
            <CommentComposer
              label="Add file comment"
              placeholder="Comment on this file…"
              busy={reviewBusy}
              onSubmit={async (body) => {
                await submitComment(body)
                setFileComposerOpen(false)
              }}
              onCancel={() => setFileComposerOpen(false)}
            />
          </div>
        ) : null}

        {fileLevel.length > 0 ? (
          <div className="space-y-1.5 border-b border-border-subtle px-3 py-2">
            <h3 className="flex items-center gap-1.5 text-ui-sm font-medium text-foreground-subtle">
              <MessageSquare aria-hidden="true" className="size-3.5 shrink-0" />
              File comments
            </h3>
            {fileLevel.map((comment) => (
              <CommentCard
                key={comment.id}
                comment={comment}
                onDelete={() => deleteComment(comment.id)}
              />
            ))}
          </div>
        ) : null}

        {file.lines.length === 0 ? (
          <div className="flex min-h-full flex-col items-center justify-center gap-1.5 px-6 py-8 text-center">
            <FileDiff aria-hidden="true" className="size-4 text-foreground-subtlest" />
            <p className="text-ui-sm text-foreground-subtlest">No diff content</p>
          </div>
        ) : (
          <div className="py-1">
            {file.lines.map((line, index) => {
              if (line.type === "hunk") {
                return <HunkRow key={`hunk-${index}`} line={line} />
              }

              const anchor = commentAnchorLine(line)
              const isSelected = selected?.index === index
              const anchored = inline.get(index)
              const sign = line.type === "add" ? "+" : line.type === "remove" ? "−" : " "
              const oldNumber = line.type === "add" ? "" : (line.oldNumber ?? "")
              const newNumber = line.type === "remove" ? "" : (line.newNumber ?? "")

              return (
                <Fragment key={`${line.type}-${index}`}>
                  <button
                    type="button"
                    onClick={() => {
                      if (anchor !== undefined) toggleLine(index, anchor)
                    }}
                    aria-pressed={isSelected}
                    aria-label={
                      anchor !== undefined
                        ? `${lineTypeLabel[line.type]} line ${anchor}: ${line.content || "blank line"}`
                        : undefined
                    }
                    title={anchor !== undefined ? `Comment on line ${anchor}` : undefined}
                    className={cn(
                      "flex w-max min-w-full border-l-2 text-left font-mono text-ui-sm leading-5 transition-colors hover:bg-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-input-border-focused",
                      rowTone[line.type],
                      isSelected && "bg-selected ring-1 ring-inset ring-info/50",
                    )}
                  >
                    <span
                      className={cn(
                        "w-10 shrink-0 select-none border-r border-border-subtle px-1 text-right text-ui-sm leading-5 tabular-nums",
                        numberTone[line.type],
                      )}
                    >
                      {oldNumber}
                    </span>
                    <span
                      className={cn(
                        "w-10 shrink-0 select-none border-r border-border-subtle px-1 text-right text-ui-sm leading-5 tabular-nums",
                        numberTone[line.type],
                      )}
                    >
                      {newNumber}
                    </span>
                    <span
                      aria-hidden="true"
                      className={cn(
                        "w-4 shrink-0 select-none text-center text-ui-sm leading-5",
                        signTone[line.type],
                      )}
                    >
                      {sign}
                    </span>
                    <span
                      className={cn(
                        "whitespace-pre px-2 leading-5",
                        contentTone[line.type],
                      )}
                    >
                      {line.content || " "}
                    </span>
                  </button>

                  {isSelected && anchor !== undefined ? (
                    <div className="border-y border-border-subtle bg-surface/40 px-3 py-2">
                      <CommentComposer
                        key={`${file.path}:${index}`}
                        label={`Comment on line ${anchor}`}
                        placeholder="Leave a review comment…"
                        busy={reviewBusy}
                        onSubmit={async (body) => {
                          await submitComment(body, anchor)
                          setSelected(null)
                        }}
                        onCancel={() => setSelected(null)}
                      />
                    </div>
                  ) : null}

                  {anchored && anchored.length > 0 ? (
                    <div className="space-y-1.5 border-l-2 border-border-subtle px-3 py-1.5">
                      {anchored.map((comment) => (
                        <CommentCard
                          key={comment.id}
                          comment={comment}
                          onDelete={() => deleteComment(comment.id)}
                        />
                      ))}
                    </div>
                  ) : null}
                </Fragment>
              )
            })}
          </div>
        )}

        {unplaced.length > 0 ? (
          <section aria-label="Comments" className="border-t border-border px-3 py-2.5">
            <h3 className="text-ui-sm font-medium text-foreground-subtle">Comments</h3>
            <div className="mt-1.5 space-y-1.5">
              {unplaced.map((comment) => (
                <CommentCard
                  key={comment.id}
                  comment={comment}
                  contextLabel={
                    comment.line !== undefined ? `Line ${comment.line}` : undefined
                  }
                  onDelete={() => deleteComment(comment.id)}
                />
              ))}
            </div>
          </section>
        ) : null}
      </div>
    </div>
  )
}
