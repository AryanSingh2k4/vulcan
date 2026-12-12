import { Brain, ChevronRight } from "lucide-react"
import { useId, useState } from "react"
import { cn } from "../../lib/utils"

/**
 * Collapsible reasoning ("Thought") block. Plain text with preserved newlines,
 * collapsed by default, matching ZCode's reasoning row.
 */
export function ReasoningBlock({
  text,
  streaming = false,
}: {
  text: string
  streaming?: boolean
}) {
  const [open, setOpen] = useState(false)
  const contentId = useId()

  if (!text.trim()) return null

  return (
    <div className="flex w-full min-w-0 flex-col">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={contentId}
        onClick={() => setOpen((current) => !current)}
        className="group/reasoning flex h-8 w-fit max-w-full items-center gap-2 rounded-lg text-left text-ui-base text-foreground-subtle transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-border-focused"
      >
        <Brain className="size-4 shrink-0" aria-hidden="true" />
        <span className="shrink-0 whitespace-nowrap font-normal">
          {streaming && !open ? "Thinking" : "Thought"}
        </span>
        <ChevronRight
          aria-hidden="true"
          className={cn(
            "size-4 shrink-0 text-foreground-subtlest opacity-0 transition-all duration-200",
            "group-hover/reasoning:opacity-100 group-focus-visible/reasoning:opacity-100",
            open && "rotate-90 opacity-100",
          )}
        />
      </button>

      {open && (
        <div
          id={contentId}
          className="mt-1 max-h-60 max-w-full overflow-auto whitespace-pre-wrap break-words border-l border-border pl-3 text-ui-sm leading-5 text-foreground-subtle"
        >
          {text}
        </div>
      )}
    </div>
  )
}
