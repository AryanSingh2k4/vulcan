import { AlertCircle, Check, Copy, Paperclip, RotateCcw } from "lucide-react"
import { useState } from "react"
import type { Message, Task } from "../../lib/data/types"
import { useVulcanStore } from "../../lib/store/useVulcanStore"
import { cn } from "../../lib/utils"
import { ApprovalCard } from "./ApprovalCard"
import { Markdown } from "./Markdown"
import { ReasoningBlock } from "./ReasoningBlock"
import { ToolCallCard } from "./ToolCallCard"
import { isErrorMessage } from "./chatLogic"

function formatMessageTime(value: string) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ""
  const now = new Date()
  const time = date.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" })
  if (date.toDateString() === now.toDateString()) return time
  const sameYear = date.getFullYear() === now.getFullYear()
  const day = date.toLocaleDateString(
    undefined,
    sameYear
      ? { month: "numeric", day: "numeric" }
      : { year: "numeric", month: "numeric", day: "numeric" },
  )
  return `${day} ${time}`
}

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false)

  async function copy() {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1200)
    } catch {
      // Clipboard access can be denied; leave the control unchanged.
    }
  }

  return (
    <button
      type="button"
      aria-label={copied ? "Copied" : "Copy message"}
      onClick={copy}
      className="grid size-6 place-items-center rounded-md text-foreground-subtle transition-colors hover:bg-hover hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-border-focused"
    >
      {copied ? (
        <Check className="size-3 text-success" aria-hidden="true" />
      ) : (
        <Copy className="size-3" aria-hidden="true" />
      )}
    </button>
  )
}

function RetryButton({ taskId }: { taskId: string }) {
  const retryTask = useVulcanStore((state) => state.retryTask)
  return (
    <button
      type="button"
      onClick={() => retryTask(taskId)}
      aria-label="Retry last request"
      className="inline-flex h-6 shrink-0 items-center gap-1 rounded-md border border-border bg-background/40 px-1.5 text-ui-xs font-medium text-foreground transition-colors hover:bg-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-border-focused"
    >
      <RotateCcw className="size-3" aria-hidden="true" />
      Retry
    </button>
  )
}

function UserMessage({ message }: { message: Message }) {
  const time = formatMessageTime(message.createdAt)
  const attachments = message.attachments ?? []
  if (!message.content && attachments.length === 0) return null

  return (
    <div className="group/user-row flex flex-col items-end">
      {attachments.length > 0 ? (
        <div
          className="mb-1.5 flex max-w-[80%] flex-wrap justify-end gap-1.5"
          aria-label="Message attachments"
        >
          {attachments.map((name, index) => (
            <span
              key={`${name}-${index}`}
              className="inline-flex max-w-60 items-center gap-1 rounded-full bg-surface px-2.5 py-1 text-ui-xs text-foreground-subtle"
              title={name}
            >
              <Paperclip className="size-3 shrink-0" aria-hidden="true" />
              <span className="truncate">{name}</span>
            </span>
          ))}
        </div>
      ) : null}

      {message.content ? (
        <div className="ml-auto max-w-[80%] whitespace-pre-wrap break-words rounded-xl bg-user-message-bubble px-4 py-2.5 text-ui-base leading-6 text-foreground">
          {message.content}
        </div>
      ) : null}

      <div className="mt-1 flex items-center gap-1 opacity-0 transition-opacity focus-within:opacity-100 group-hover/user-row:opacity-100">
        {time && (
          <span className="select-none px-1 text-ui-xs text-foreground-subtlest">{time}</span>
        )}
        {message.content ? <CopyButton text={message.content} /> : null}
      </div>
    </div>
  )
}

function AssistantMessage({
  message,
  taskId,
  retryable,
}: {
  message: Message
  taskId: string
  retryable: boolean
}) {
  const thoughtTools = (message.tools ?? []).filter((tool) => (tool.kind as string) === "thought")
  const tools = (message.tools ?? []).filter((tool) => (tool.kind as string) !== "thought")
  const reasoning =
    message.reasoning?.trim() ||
    thoughtTools
      .map((tool) => tool.detail ?? tool.target ?? tool.title)
      .filter(Boolean)
      .join("\n\n")
  const failed = isErrorMessage(message)

  return (
    <div className="group/assistant-row flex w-full min-w-0 flex-col gap-1">
      {reasoning && (
        <ReasoningBlock text={reasoning} streaming={message.streaming} />
      )}

      {message.content && (
        <div className={cn("w-full min-w-0", failed ? "text-destructive" : "text-foreground")}>
          <Markdown>{message.content}</Markdown>
        </div>
      )}

      {tools.length > 0 && (
        <div
          className={
            message.content ? "mt-5 flex w-full flex-col gap-1" : "flex w-full flex-col gap-1"
          }
        >
          {tools.map((tool) => (
            <ToolCallCard key={tool.id} tool={tool} />
          ))}
        </div>
      )}

      {message.approval && (
        <div className="mt-3">
          <ApprovalCard approval={message.approval} taskId={taskId} />
        </div>
      )}

      {retryable ? (
        <div className="mt-1 flex items-center gap-2">
          <RetryButton taskId={taskId} />
        </div>
      ) : null}
    </div>
  )
}

export function MessageItem({
  message,
  task,
  isLast = false,
}: {
  message: Message
  task: Task
  isLast?: boolean
}) {
  if (message.role === "system") {
    if (isErrorMessage(message)) {
      return (
        <div className="flex justify-center px-4 py-1">
          <div
            role="alert"
            className="flex max-w-full items-center gap-2 rounded-lg border border-destructive/25 bg-destructive-surface px-2.5 py-1.5 text-ui-xs text-destructive-surface-foreground"
          >
            <AlertCircle className="size-3.5 shrink-0" aria-hidden="true" />
            <span className="min-w-0 break-words text-left">{message.content}</span>
            <RetryButton taskId={task.id} />
          </div>
        </div>
      )
    }
    return (
      <div className="flex justify-center px-4 py-1">
        <span className="text-center text-ui-xs text-foreground-subtlest">{message.content}</span>
      </div>
    )
  }

  if (message.role === "user") {
    return <UserMessage message={message} />
  }

  const retryable = isErrorMessage(message) || (task.status === "failed" && isLast)

  return <AssistantMessage message={message} taskId={task.id} retryable={retryable} />
}
