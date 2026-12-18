import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react"
import { MessageSquare } from "lucide-react"
import { Button } from "../../../components/ui/button"
import { cn } from "../../../lib/utils"

interface CommentComposerProps {
  label: string
  placeholder?: string
  submitLabel?: string
  busy?: boolean
  className?: string
  onSubmit: (body: string) => Promise<void> | void
  onCancel: () => void
}

export function CommentComposer({
  label,
  placeholder = "Leave a review comment…",
  submitLabel = "Add comment",
  busy = false,
  className,
  onSubmit,
  onCancel,
}: CommentComposerProps) {
  const [draft, setDraft] = useState("")
  const [submitting, setSubmitting] = useState(false)
  const formRef = useRef<HTMLFormElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    textareaRef.current?.focus({ preventScroll: true })
    formRef.current?.scrollIntoView?.({ block: "nearest" })
  }, [])

  const trimmed = draft.trim()
  const disabled = !trimmed || submitting || busy

  async function submit() {
    if (disabled) return
    setSubmitting(true)
    try {
      await onSubmit(trimmed)
      setDraft("")
    } finally {
      setSubmitting(false)
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    void submit()
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Escape") {
      event.preventDefault()
      onCancel()
      return
    }
    if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
      event.preventDefault()
      void submit()
    }
  }

  return (
    <form ref={formRef} onSubmit={handleSubmit} className={cn("min-w-0", className)}>
      <div className="flex min-w-0 items-center gap-1.5 text-ui-sm text-foreground-subtle">
        <MessageSquare aria-hidden="true" className="size-3.5 shrink-0" />
        <span className="min-w-0 flex-1 truncate">{label}</span>
      </div>
      <textarea
        ref={textareaRef}
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        onKeyDown={handleKeyDown}
        rows={2}
        placeholder={placeholder}
        aria-label={label}
        className="mt-1.5 min-h-16 w-full min-w-0 resize-y rounded-lg border border-input-border bg-input px-2.5 py-1.5 text-ui-sm leading-5 text-foreground placeholder:text-foreground-subtlest hover:border-input-border-hover focus-visible:border-input-border-focused focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-input-border-focused"
      />
      <div className="mt-1.5 flex items-center justify-end gap-1.5">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="h-7 px-2 text-ui-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-border-focused"
          onClick={onCancel}
          disabled={submitting}
        >
          Cancel
        </Button>
        <Button
          type="submit"
          variant="primary"
          size="sm"
          className="h-7 px-2.5 text-ui-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-border-focused"
          disabled={disabled}
        >
          {submitLabel}
        </Button>
      </div>
    </form>
  )
}
