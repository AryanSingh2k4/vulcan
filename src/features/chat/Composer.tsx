import { ArrowUp, Paperclip, Plus, ShieldCheck, Square } from "lucide-react"
import { useEffect, useRef, useState } from "react"
import { Tooltip } from "../../components/ui/tooltip"
import type { Task } from "../../lib/data/types"
import { useVulcanStore } from "../../lib/store/useVulcanStore"
import { cn } from "../../lib/utils"
import { ModelPicker } from "../layout/ModelPicker"

export function Composer({ task }: { task: Task }) {
  const sendMessage = useVulcanStore((state) => state.sendMessage)
  const stopTask = useVulcanStore((state) => state.stopTask)
  const [value, setValue] = useState("")
  const [askBefore, setAskBefore] = useState(true)
  const ref = useRef<HTMLTextAreaElement>(null)
  const running = task.status === "running"

  useEffect(() => {
    const element = ref.current
    if (!element) return
    element.style.height = "0px"
    element.style.height = `${Math.min(200, element.scrollHeight)}px`
  }, [value])

  function submit() {
    if (!value.trim()) return
    sendMessage(task.id, value)
    setValue("")
    if (ref.current) ref.current.style.height = "0px"
  }

  return (
    <div className="px-6 pb-4 pt-2">
      <div className="mx-auto w-full max-w-[760px]">
        <div className="rounded-2xl border border-border bg-card p-2.5 transition-colors focus-within:border-border-strong">
          <textarea
            ref={ref}
            value={value}
            onChange={(event) => setValue(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
                event.preventDefault()
                submit()
              }
              if (event.key === "Escape") event.currentTarget.blur()
            }}
            rows={1}
            placeholder="Ask for follow-up changes"
            className="max-h-[200px] min-h-[44px] w-full resize-none bg-transparent px-1.5 pb-2 pt-1 text-ui-base leading-6 text-foreground outline-none placeholder:text-foreground-subtlest"
          />

          <div className="flex items-center gap-1">
            <Tooltip content="Attach">
              <button
                aria-label="Attach"
                className="grid size-7 place-items-center rounded-md text-foreground-subtlest transition-colors hover:bg-surface-hover hover:text-foreground-subtle"
              >
                <Plus className="size-4" />
              </button>
            </Tooltip>

            <button
              onClick={() => setAskBefore((current) => !current)}
              className={cn(
                "flex h-7 items-center gap-1.5 rounded-md px-1.5 text-ui-xs transition-colors",
                askBefore
                  ? "text-foreground-subtle hover:bg-surface-hover hover:text-foreground"
                  : "text-foreground-subtlest hover:bg-surface-hover hover:text-foreground-subtle",
              )}
            >
              <ShieldCheck className="size-3.5" />
              {askBefore ? "Ask before changes" : "Auto-approve"}
            </button>

            <div className="ml-auto flex items-center gap-1">
              <ModelPicker compact />
              {running && (
                <Tooltip content="Stop">
                  <button
                    aria-label="Stop this run"
                    onClick={() => stopTask(task.id)}
                    className="grid size-7 place-items-center rounded-md text-foreground-subtlest transition-colors hover:bg-surface-hover hover:text-destructive"
                  >
                    <Square className="size-3 fill-current" />
                  </button>
                </Tooltip>
              )}
              <button
                aria-label="Send message"
                onClick={submit}
                disabled={!value.trim()}
                className="grid size-7 place-items-center rounded-full bg-brand text-foreground-inverse transition-colors hover:bg-brand-hover disabled:cursor-default disabled:bg-tag disabled:text-foreground-subtlest"
              >
                <ArrowUp className="size-4" strokeWidth={2.2} />
              </button>
            </div>
          </div>
        </div>

        <div className="mt-1.5 flex items-center justify-between px-1 text-ui-2xs text-foreground-subtlest">
          <span className="flex items-center gap-1">
            <Paperclip className="size-3" />
            Drop files or @ mention a path
          </span>
          <span>Enter to send · Shift+Enter for newline</span>
        </div>
      </div>
    </div>
  )
}
