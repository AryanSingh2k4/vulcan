import type { ReviewComment } from "../../../lib/db/types"
import { useVulcanStore } from "../../../lib/store/useVulcanStore"
import { cn } from "../../../lib/utils"
import { CommentCard } from "./CommentCard"

interface OtherFileCommentsProps {
  taskId: string
  comments: readonly ReviewComment[]
  className?: string
}

export function OtherFileComments({ taskId, comments, className }: OtherFileCommentsProps) {
  const removeReviewComment = useVulcanStore((state) => state.removeReviewComment)

  if (comments.length === 0) return null

  return (
    <section aria-label="Comments on other files" className={cn("min-w-0", className)}>
      <h3 className="text-ui-sm font-medium text-foreground-subtle">Comments</h3>
      <div className="mt-1.5 space-y-1.5">
        {comments.map((comment) => (
          <CommentCard
            key={comment.id}
            comment={comment}
            contextLabel={
              comment.line !== undefined ? `${comment.path}:${comment.line}` : comment.path
            }
            onDelete={() => removeReviewComment(taskId, comment.id)}
          />
        ))}
      </div>
    </section>
  )
}
