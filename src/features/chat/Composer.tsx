import { ArrowUp, ChevronDown, Plus, ShieldAlert, ShieldCheck, Square } from "lucide-react"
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
  const showStop = running && value.trim().length === 0

  useEffect(() => {
    const element = ref.current
    if (!element) return
    element.style.height = "0px"
    element.style.height = `${Math.min(160, element.scrollHeight)}px`
  }, [value])

  function submit() {
    if (!value.trim()) return
    sendMessage(task.id, value)
    setValue("")
    if (ref.current) ref.current.style.height = "0px"
  }

  return (
    <div className="sticky bottom-0 z-20 w-full shrink-0">
      <div className="mx-auto w-full max-w-[1152px] px-4 pb-4 pt-2">
        <form
          onSubmit={(event) => {
            event.preventDefault()
            submit()
          }}
        >
          <div className="chat-composer-input-surface relative w-full">
            <div
              className={cn(
                "@container/composer relative flex flex-col gap-3 overflow-hidden rounded-2xl border-[0.5px] border-input-border bg-input p-3",
                "shadow-(--shadow-composer-soft) transition-colors",
                "hover:border-input-border-hover focus-within:border-input-border-focused focus-within:bg-input-focused",
              )}
            >
              <textarea
                ref={ref}
                value={value}
                rows={1}
                onChange={(event) => setValue(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
                    event.preventDefault()
                    submit()
                  }
                  if (event.key === "Escape") event.currentTarget.blur()
                }}
                placeholder={
                  running
                    ? "Keep typing to queue follow-up changes"
                    : "Ask for follow-up changes"
                }
                className="max-h-40 min-h-10 w-full resize-none overflow-y-auto bg-transparent text-ui-base leading-5 text-foreground outline-none placeholder:text-foreground-subtlest"
              />

              <div className="flex items-end gap-3">
                <div className="flex min-w-0 flex-1 items-center gap-1">
                  <Tooltip content="Attach files or add context">
                    <button
                      type="button"
                      aria-label="Attach"
                      className="grid size-7 shrink-0 place-items-center rounded-lg text-foreground-subtle transition-colors hover:bg-hover hover:text-foreground"
                    >
                      <Plus className="size-4" />
                    </button>
                  </Tooltip>

                  <button
                    type="button"
                    onClick={() => setAskBefore((current) => !current)}
                    aria-label={askBefore ? "Ask before changes" : "Full access"}
                    className={cn(
                      "group/mode flex h-7 min-w-0 shrink items-center gap-1 rounded-lg px-2 text-ui-base transition-colors hover:bg-hover",
                      askBefore ? "text-icon-blue" : "text-warning",
                    )}
                  >
                    {askBefore ? (
                      <ShieldCheck className="size-4 shrink-0" />
                    ) : (
                      <ShieldAlert className="size-4 shrink-0" />
                    )}
                    <span className="hidden truncate @min-[26rem]/composer:inline">
                      {askBefore ? "Ask before changes" : "Full access"}
                    </span>
                    <ChevronDown className="size-3.5 shrink-0 text-foreground-subtle" />
                  </button>
                </div>

                <div className="ml-auto flex shrink-0 items-center justify-end gap-1.5">
                  <ModelPicker compact />

                  {showStop ? (
                    <Tooltip content="Stop">
                      <button
                        type="button"
                        aria-label="Stop this run"
                        onClick={() => stopTask(task.id)}
                        className="grid size-7 place-items-center rounded-full bg-secondary text-foreground transition-colors hover:bg-secondary/80"
                      >
                        <Square className="size-4 fill-current" />
                      </button>
                    </Tooltip>
                  ) : (
                    <button
                      type="submit"
                      aria-label="Send message"
                      disabled={!value.trim()}
                      className="grid size-7 place-items-center rounded-full bg-brand text-foreground-inverse transition-colors hover:bg-brand/80 disabled:cursor-default disabled:bg-tag disabled:text-foreground-subtlest"
                    >
                      <ArrowUp className="size-4" strokeWidth={2.2} />
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </form>
      </div>
    </div>
  )
}
