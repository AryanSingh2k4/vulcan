import ReactMarkdown from "react-markdown"
import remarkGfm from "remark-gfm"
import type { Message, Task } from "../../lib/data/types"
import { ApprovalCard } from "./ApprovalCard"
import { ToolCallCard } from "./ToolCallCard"

function Markdown({ children }: { children: string }) {
  return (
    <ReactMarkdown
      remarkPlugins={[remarkGfm]}
      components={{
        p: ({ children }) => (
          <p className="my-2 text-ui-base leading-[1.65] text-foreground">{children}</p>
        ),
        strong: ({ children }) => <strong className="font-semibold text-foreground">{children}</strong>,
        em: ({ children }) => <em className="italic text-foreground-subtle">{children}</em>,
        a: ({ href, children }) => (
          <a
            href={href}
            target="_blank"
            rel="noreferrer"
            className="text-info underline decoration-info/30 underline-offset-2 hover:decoration-info"
          >
            {children}
          </a>
        ),
        ul: ({ children }) => (
          <ul className="my-2 list-disc space-y-1 pl-5 text-ui-base leading-[1.65] text-foreground">
            {children}
          </ul>
        ),
        ol: ({ children }) => (
          <ol className="my-2 list-decimal space-y-1 pl-5 text-ui-base leading-[1.65] text-foreground">
            {children}
          </ol>
        ),
        li: ({ children }) => <li className="leading-[1.65]">{children}</li>,
        h1: ({ children }) => (
          <h1 className="mb-2 mt-4 text-ui-xl font-semibold text-foreground">{children}</h1>
        ),
        h2: ({ children }) => (
          <h2 className="mb-2 mt-4 text-ui-lg font-semibold text-foreground">{children}</h2>
        ),
        h3: ({ children }) => (
          <h3 className="mb-1.5 mt-3 text-ui-base font-semibold text-foreground">{children}</h3>
        ),
        blockquote: ({ children }) => (
          <blockquote className="my-3 border-l border-border-strong pl-3 text-foreground-subtle">
            {children}
          </blockquote>
        ),
        code: ({ className, children }) => {
          if (className) {
            return <code className="font-mono text-ui-sm text-foreground-subtle">{children}</code>
          }
          return (
            <code className="rounded bg-tag px-1 py-0.5 font-mono text-ui-sm text-foreground">
              {children}
            </code>
          )
        },
        pre: ({ children }) => (
          <pre className="my-3 overflow-x-auto rounded-lg border border-border bg-background p-3 font-mono text-ui-sm leading-5">
            {children}
          </pre>
        ),
        table: ({ children }) => (
          <div className="my-3 overflow-x-auto rounded-lg border border-border">
            <table className="w-full border-collapse text-ui-sm">{children}</table>
          </div>
        ),
        th: ({ children }) => (
          <th className="border-b border-border bg-surface px-2.5 py-1.5 text-left text-ui-xs font-medium text-foreground">
            {children}
          </th>
        ),
        td: ({ children }) => (
          <td className="border-b border-border-subtle px-2.5 py-1.5 text-foreground-subtle">{children}</td>
        ),
        hr: () => <hr className="my-4 border-border-subtle" />,
      }}
    >
      {children}
    </ReactMarkdown>
  )
}

export function MessageItem({ message, task }: { message: Message; task: Task }) {
  if (message.role === "system") {
    return (
      <div className="flex justify-center">
        <span className="text-ui-xs text-foreground-subtlest">{message.content}</span>
      </div>
    )
  }

  if (message.role === "user") {
    return (
      <div className="flex justify-end">
        <div className="max-w-[82%] rounded-2xl rounded-br-md bg-user-bubble px-3.5 py-2.5">
          <p className="whitespace-pre-wrap text-ui-base leading-[1.65] text-foreground">
            {message.content}
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-w-0">
      {message.content ? (
        <div className="text-foreground">
          <Markdown>{message.content}</Markdown>
          {message.streaming && (
            <span className="ml-0.5 inline-block h-3.5 w-1 translate-y-0.5 rounded-sm bg-foreground align-baseline animate-vulcan-caret" />
          )}
        </div>
      ) : message.streaming ? (
        <div className="py-1 text-ui-sm text-foreground-subtlest">Thinking…</div>
      ) : null}

      {message.tools && message.tools.length > 0 && (
        <div className="mt-1.5 space-y-px">
          {message.tools.map((tool) => (
            <ToolCallCard key={tool.id} tool={tool} />
          ))}
        </div>
      )}

      {message.approval && <ApprovalCard approval={message.approval} taskId={task.id} />}
    </div>
  )
}
