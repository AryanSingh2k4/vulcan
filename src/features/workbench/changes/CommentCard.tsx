import { Trash2 } from "lucide-react"
import type { ReviewComment } from "../../../lib/db/types"
import { cn } from "../../../lib/utils"
import { formatCommentTime } from "./reviewHelpers"

interface CommentCardProps {
  comment: ReviewComment
  onDelete: () => void | Promise<void>
  /** Extra location hint, e.g. a path or line number for unplaced comments. */
  contextLabel?: string
  className?: string
}

export function CommentCard({ comment, onDelete, contextLabel, className }: CommentCardProps) {
  const time = formatCommentTime(comment.createdAt)

  return (
    <div className={cn("min-w-0 rounded-lg border border-border bg-surface px-2.5 py-2", className)}>
      <div className="flex min-w-0 items-center gap-1.5 text-ui-sm">
        <span className="shrink-0 font-medium text-foreground">You</span>
        {time ? (
          <>
            <span aria-hidden="true" className="shrink-0 text-foreground-subtlest">
              ·
            </span>
            <span className="shrink-0 text-foreground-subtlest">{time}</span>
          </>
        ) : null}
        {contextLabel ? (
          <span
            className="min-w-0 flex-1 truncate font-mono text-ui-sm text-foreground-subtlest"
            title={contextLabel}
          >
            · {contextLabel}
          </span>
        ) : (
          <span className="min-w-0 flex-1" />
        )}
        <button
          type="button"
          aria-label="Delete comment"
          title="Delete comment"
          onClick={() => void onDelete()}
          className="-mr-1 grid size-6 shrink-0 place-items-center rounded-md text-foreground-subtlest transition-colors hover:bg-hover hover:text-destructive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-border-focused"
        >
          <Trash2 aria-hidden="true" className="size-3.5" />
        </button>
      </div>
      <p className="mt-1 whitespace-pre-wrap break-words text-ui-sm leading-5 text-foreground-subtle">
        {comment.body}
      </p>
    </div>
  )
}
