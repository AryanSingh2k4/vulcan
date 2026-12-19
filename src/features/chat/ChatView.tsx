import { AlertCircle, Plus, RotateCcw } from "lucide-react"
import { useEffect, useRef } from "react"
import { VulcanMark } from "../../components/brand/VulcanMark"
import { taskTemplates } from "../../lib/data/templates"
import type { Message } from "../../lib/data/types"
import { useVulcanStore } from "../../lib/store/useVulcanStore"
import { Composer } from "./Composer"
import { ContextUsage } from "./ContextUsage"
import { InboxPanel } from "./InboxPanel"
import { MessageItem } from "./MessageItem"
import { TodoPanel } from "./TodoPanel"
import { WorkspacePicker } from "./WorkspacePicker"
import { shouldShowFailedBanner, shouldShowInlinePlan } from "./chatLogic"

const BOTTOM_ANCHOR_EPSILON_PX = 48

/** A turn starts at a user message; assistant/system rows attach to it. */
function groupTurns(messages: Message[]) {
  const turns: { id: string; messages: Message[] }[] = []
  for (const message of messages) {
    if (message.role === "user" || turns.length === 0) {
      turns.push({ id: message.id, messages: [message] })
      continue
    }
    turns[turns.length - 1].messages.push(message)
  }
  return turns
}

export function ChatView() {
  const tasks = useVulcanStore((state) => state.tasks)
  const activeTaskId = useVulcanStore((state) => state.activeTaskId)
  const messagesByTask = useVulcanStore((state) => state.messages)
  const plans = useVulcanStore((state) => state.plans)
  const sendMessage = useVulcanStore((state) => state.sendMessage)
  const retryTask = useVulcanStore((state) => state.retryTask)
  const engine = useVulcanStore((state) => state.engine)
  const engineError = useVulcanStore((state) => state.engineError)
  const engineBusy = useVulcanStore((state) => state.engineBusy)
  const bootstrapEngine = useVulcanStore((state) => state.bootstrapEngine)
  const scrollRef = useRef<HTMLDivElement>(null)
  const followingRef = useRef(true)

  const task = tasks.find((item) => item.id === activeTaskId) ?? tasks[0]
  const messages = task ? (messagesByTask[task.id] ?? []) : []
  const plan = task ? (plans[task.id] ?? []) : []
  const turns = groupTurns(messages)
  const last = messages[messages.length - 1]

  // Switching tasks always lands at the newest message.
  useEffect(() => {
    followingRef.current = true
    const element = scrollRef.current
    if (element) element.scrollTop = element.scrollHeight
  }, [task?.id])

  // Stick to the bottom only while the reader is already near it (48px).
  useEffect(() => {
    const element = scrollRef.current
    if (!element) return
    const handleScroll = () => {
      followingRef.current =
        element.scrollHeight - element.scrollTop - element.clientHeight <=
        BOTTOM_ANCHOR_EPSILON_PX
    }
    element.addEventListener("scroll", handleScroll, { passive: true })
    return () => element.removeEventListener("scroll", handleScroll)
  }, [])

  useEffect(() => {
    const element = scrollRef.current
    if (!element || !followingRef.current) return
    const stick = () => {
      element.scrollTop = element.scrollHeight
    }
    stick()
    const frame = window.requestAnimationFrame(stick)
    const timeout = window.setTimeout(stick, 80)
    return () => {
      window.cancelAnimationFrame(frame)
      window.clearTimeout(timeout)
    }
  }, [
    messages.length,
    last?.content,
    last?.reasoning,
    last?.tools?.length,
    last?.approval?.status,
  ])

  if (!task) {
    const offline = !engine.connected
    const detail = engineError ?? "The isolated Vulcan engine is not running."
    const portConflict = /port 4319.*in use|4319.*in use/i.test(detail)
    const summary = engineBusy
      ? "Vulcan is starting its private engine."
      : portConflict
        ? "Another Vulcan engine is still running on port 4319. Close the other window, then retry."
        : offline
          ? "Vulcan could not start its private engine."
          : "Create a task to get started."
    return (
      <div className="flex h-full flex-col items-center justify-center gap-2 overflow-y-auto px-6 py-8 text-center">
        <VulcanMark size="xl" />
        <h2 className="mt-2 text-ui-lg font-medium text-foreground">
          {engineBusy ? "Starting the engine…" : offline ? "Engine offline" : "No task selected"}
        </h2>
        <p className="max-w-md text-ui-sm leading-5 text-foreground-subtle">{summary}</p>
        <WorkspacePicker className="mt-3" />
        {!engineBusy && offline ? (
          <>
            <details className="mt-2 w-full max-w-xl text-left">
              <summary className="cursor-pointer text-ui-sm text-foreground-subtlest hover:text-foreground-subtle">
                Show details
              </summary>
              <pre className="mt-2 max-h-40 overflow-auto whitespace-pre-wrap rounded-lg border border-border bg-surface p-2 font-mono text-ui-xs text-foreground-subtle">
                {detail}
              </pre>
            </details>
            <button
              type="button"
              onClick={() => void bootstrapEngine()}
              className="mt-3 rounded-lg border border-border bg-surface px-3 py-1.5 text-ui-sm text-foreground transition-colors hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-border-focused"
            >
              Retry connection
            </button>
          </>
        ) : null}
      </div>
    )
  }

  const showInlinePlan = shouldShowInlinePlan(plan)
  const showFailedBanner = shouldShowFailedBanner(task.status, last)

  return (
    <div className="flex h-full min-w-0 flex-col">
      <div
        ref={scrollRef}
        className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto [scrollbar-gutter:stable_both_edges]"
      >
        <div className="flex min-h-full flex-col">
          {messages.every((message) => message.role === "system") ? (
            <div className="mx-auto flex w-full max-w-[1152px] flex-1 flex-col items-center justify-center px-4 pb-6 pt-10 text-center">
              <VulcanMark size="xl" />
              <h2 className="mt-4 text-ui-lg font-medium text-foreground">What should we build?</h2>
              <p className="mt-1 max-w-sm text-ui-sm text-foreground-subtle">
                Describe the outcome. Vulcan will plan, edit, test, and surface anything that needs
                your approval.
              </p>
              <WorkspacePicker className="mt-5" />
              <div className="mt-4 flex w-full max-w-sm flex-col items-stretch gap-0.5">
                {taskTemplates.map((template) => (
                  <button
                    key={template}
                    type="button"
                    onClick={() => sendMessage(task.id, template)}
                    className="flex items-center gap-2 rounded-lg px-3 py-1.5 text-left text-ui-sm text-foreground-subtle transition-colors hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-border-focused"
                  >
                    <Plus className="size-3.5 shrink-0 text-foreground-subtlest" aria-hidden="true" />
                    {template}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="mx-auto w-full max-w-[1152px] px-4 pb-6">
              <div className="flex flex-col">
                {turns.map((turn) => {
                  const systemOnly = turn.messages.every((message) => message.role === "system")
                  return (
                    <section
                      key={turn.id}
                      className={
                        systemOnly
                          ? "flex w-full flex-col gap-5 py-2"
                          : "flex w-full flex-col gap-5 pb-5 pt-14"
                      }
                    >
                      {turn.messages.map((message) => (
                        <MessageItem
                          key={message.id}
                          message={message}
                          task={task}
                          isLast={message.id === last?.id}
                        />
                      ))}
                    </section>
                  )
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      {showInlinePlan || showFailedBanner ? (
        <div className="mx-auto flex w-full max-w-[1152px] shrink-0 flex-col gap-2 px-4 pt-2">
          {showInlinePlan ? (
            <TodoPanel steps={plan} running={task.status === "running"} />
          ) : null}
          {showFailedBanner ? (
            <div
              role="alert"
              className="flex items-center gap-2 rounded-xl border border-destructive/25 bg-destructive-surface px-3 py-2 text-ui-sm text-destructive-surface-foreground"
            >
              <AlertCircle className="size-4 shrink-0" aria-hidden="true" />
              <span className="min-w-0 flex-1">
                The last run failed. Retry the request or send a new message.
              </span>
              <button
                type="button"
                onClick={() => retryTask(task.id)}
                aria-label="Retry last request"
                className="inline-flex h-7 shrink-0 items-center gap-1.5 rounded-lg border border-destructive/25 bg-background/40 px-2.5 text-ui-sm font-medium text-foreground transition-colors hover:bg-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-border-focused"
              >
                <RotateCcw className="size-3.5" aria-hidden="true" />
                Retry
              </button>
            </div>
          ) : null}
        </div>
      ) : null}

      <div className="sticky bottom-0 z-20 flex w-full shrink-0 flex-col">
        <div className="mx-auto w-full max-w-[1152px] px-4">
          <InboxPanel task={task} />
        </div>
        <div className="mx-auto flex w-full max-w-[1152px] items-center px-4">
          <ContextUsage task={task} />
        </div>
        <Composer task={task} />
      </div>
    </div>
  )
}
