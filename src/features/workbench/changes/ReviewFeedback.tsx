import { useState } from "react"
import { Send } from "lucide-react"
import { Button } from "../../../components/ui/button"
import type { ReviewComment } from "../../../lib/db/types"
import { useVulcanStore } from "../../../lib/store/useVulcanStore"
import { cn } from "../../../lib/utils"

interface ReviewFeedbackProps {
  taskId: string
  comments: readonly ReviewComment[]
  className?: string
}

export function ReviewFeedback({ taskId, comments, className }: ReviewFeedbackProps) {
  const [summary, setSummary] = useState("")
  const [sending, setSending] = useState(false)
  const sendReviewComments = useVulcanStore((state) => state.sendReviewComments)
  const reviewBusy = useVulcanStore((state) => state.reviewBusy)

  const trimmed = summary.trim()
  const canSend = (comments.length > 0 || trimmed.length > 0) && !reviewBusy && !sending

  async function handleSend() {
    if (!canSend) return
    setSending(true)
    try {
      await sendReviewComments(taskId, trimmed || undefined)
      setSummary("")
    } finally {
      setSending(false)
    }
  }

  return (
    <section
      className={cn("min-w-0 border-b border-border px-3 py-2.5", className)}
      aria-label="Review feedback"
    >
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-ui-sm font-medium text-foreground-subtle">Review feedback</h3>
        <span className="shrink-0 text-ui-sm tabular-nums text-foreground-subtlest">
          {comments.length} {comments.length === 1 ? "comment" : "comments"}
        </span>
      </div>
      <textarea
        value={summary}
        onChange={(event) => setSummary(event.target.value)}
        rows={2}
        placeholder="Summarize what the agent should change…"
        aria-label="Review summary"
        className="mt-1.5 min-h-14 w-full min-w-0 resize-y rounded-lg border border-input-border bg-input px-2.5 py-1.5 text-ui-sm leading-5 text-foreground placeholder:text-foreground-subtlest hover:border-input-border-hover focus-visible:border-input-border-focused focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-input-border-focused"
      />
      <div className="mt-1.5 flex items-center justify-end">
        <Button
          type="button"
          variant="primary"
          size="sm"
          disabled={!canSend}
          onClick={() => void handleSend()}
          className="h-7 px-2.5 text-ui-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-border-focused"
        >
          <Send aria-hidden="true" className="size-3.5" />
          Send to agent
        </Button>
      </div>
    </section>
  )
}
