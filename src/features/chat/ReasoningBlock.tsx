import { Brain, ChevronRight, LoaderCircle } from "lucide-react"
import { useId, useState } from "react"
import { cn } from "../../lib/utils"
import { reasoningPreview } from "./chatLogic"

/**
 * Collapsible reasoning ("Thinking") block. Plain text with preserved newlines,
 * collapsed by default, matching the compact reasoning row pattern. While the engine is
 * still streaming reasoning it shows a "Thinking" label, a spinner, and the
 * latest line as a compact preview.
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

  const preview = streaming && !open ? reasoningPreview(text) : ""

  return (
    <div className="flex w-full min-w-0 flex-col">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={contentId}
        onClick={() => setOpen((current) => !current)}
        className="group/reasoning flex min-h-8 w-fit max-w-full items-center gap-2 rounded-lg text-left text-ui-base text-foreground-subtle transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-border-focused"
      >
        <Brain
          className={cn(
            "size-4 shrink-0",
            streaming ? "text-foreground" : "text-foreground-subtle",
          )}
          aria-hidden="true"
        />
        <span className="shrink-0 whitespace-nowrap font-normal">
          {streaming ? "Thinking" : "Thought"}
        </span>
        {streaming ? (
          <LoaderCircle
            className="size-3.5 shrink-0 animate-spin motion-reduce:animate-none text-foreground-subtle"
            aria-hidden="true"
          />
        ) : null}
        {preview ? (
          <span className="min-w-0 flex-1 truncate text-ui-sm text-foreground-subtlest">
            {preview}
          </span>
        ) : null}
        <ChevronRight
          aria-hidden="true"
          className={cn(
            "size-4 shrink-0 text-foreground-subtlest opacity-0 transition-all duration-200",
            "group-hover/reasoning:opacity-100 group-focus-visible/reasoning:opacity-100",
            open && "rotate-90 opacity-100",
          )}
        />
      </button>

      {open ? (
        <div
          id={contentId}
          role="region"
          aria-label="Reasoning"
          className="mt-1 max-h-60 max-w-full overflow-auto whitespace-pre-wrap break-words border-l border-border pl-3 text-ui-sm leading-5 text-foreground-subtle"
        >
          {text}
          {streaming ? (
            <span
              aria-hidden="true"
              className="ml-0.5 inline-block h-3.5 w-1.5 translate-y-0.5 rounded-[1px] animate-vulcan-caret bg-foreground-subtle"
            />
          ) : null}
        </div>
      ) : null}
    </div>
  )
}
