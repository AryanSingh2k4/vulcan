import { Plus } from "lucide-react"
import { useEffect, useRef } from "react"
import { VulcanMark } from "../../components/brand/VulcanMark"
import { taskTemplates } from "../../lib/data/mock"
import { useVulcanStore } from "../../lib/store/useVulcanStore"
import { TaskHeader } from "../layout/TaskHeader"
import { Composer } from "./Composer"
import { MessageItem } from "./MessageItem"

export function ChatView() {
  const tasks = useVulcanStore((state) => state.tasks)
  const activeTaskId = useVulcanStore((state) => state.activeTaskId)
  const messagesByTask = useVulcanStore((state) => state.messages)
  const sendMessage = useVulcanStore((state) => state.sendMessage)
  const scrollRef = useRef<HTMLDivElement>(null)

  const task = tasks.find((item) => item.id === activeTaskId) ?? tasks[0]
  const messages = task ? (messagesByTask[task.id] ?? []) : []
  const last = messages[messages.length - 1]

  useEffect(() => {
    const element = scrollRef.current
    if (!element) return
    const scrollToBottom = () => {
      element.scrollTop = element.scrollHeight
    }
    scrollToBottom()
    const frame = window.requestAnimationFrame(scrollToBottom)
    const timeout = window.setTimeout(scrollToBottom, 80)
    return () => {
      window.cancelAnimationFrame(frame)
      window.clearTimeout(timeout)
    }
  }, [messages.length, last?.content])

  if (!task) {
    return (
      <div className="grid h-full place-items-center text-ui-sm text-foreground-subtle">
        Create a task to get started.
      </div>
    )
  }

  return (
    <div className="flex h-full min-w-0 flex-col">
      <TaskHeader task={task} />

      <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto w-full max-w-[760px] px-6 py-5">
          {messages.length === 0 ? (
            <div className="flex min-h-[420px] flex-col items-center justify-center text-center">
              <VulcanMark size="lg" withWordmark={false} />
              <h2 className="mt-4 text-ui-xl font-medium tracking-[-0.01em] text-foreground">
                What should we build?
              </h2>
              <p className="mt-1 max-w-sm text-ui-sm leading-6 text-foreground-subtle">
                Describe the outcome. Vulcan will plan, edit, test, and surface anything that needs
                your approval.
              </p>
              <div className="mt-5 flex flex-col items-stretch gap-0.5">
                {taskTemplates.map((template) => (
                  <button
                    key={template}
                    onClick={() => sendMessage(task.id, template)}
                    className="flex items-center gap-2 rounded-md px-3 py-1.5 text-left text-ui-sm text-foreground-subtle transition-colors hover:bg-surface hover:text-foreground"
                  >
                    <Plus className="size-3.5 text-foreground-subtlest" />
                    {template}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              {messages.map((message) => (
                <MessageItem key={message.id} message={message} task={task} />
              ))}
            </div>
          )}
        </div>
      </div>

      <Composer task={task} />
    </div>
  )
}
