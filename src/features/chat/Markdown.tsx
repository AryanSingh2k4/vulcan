import ReactMarkdown from "react-markdown"
import remarkGfm from "remark-gfm"
import { cn } from "../../lib/utils"

/**
 * Assistant markdown surface (ZCode MessageResponse typography).
 * Body copy is 14px / 24px; headings step up via the ui-* scale.
 */
export function Markdown({ children }: { children: string }) {
  return (
    <div className="min-w-0 text-ui-base leading-6 [&>*:first-child]:mt-0 [&>*:last-child]:mb-0">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          p: ({ children }) => <p className="mb-3">{children}</p>,
          strong: ({ children }) => <strong className="font-medium">{children}</strong>,
          em: ({ children }) => <em className="italic">{children}</em>,
          a: ({ href, children }) => (
            <a
              href={href}
              target="_blank"
              rel="noreferrer"
              className="break-words font-medium text-icon-blue underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-border-focused"
            >
              {children}
            </a>
          ),
          ul: ({ children }) => (
            <ul className="my-3 list-disc space-y-1 pl-5 marker:text-foreground-subtlest">
              {children}
            </ul>
          ),
          ol: ({ children, start }) => (
            <ol
              start={start}
              className="my-3 list-decimal space-y-1 pl-5 marker:text-foreground-subtlest"
            >
              {children}
            </ol>
          ),
          li: ({ children }) => (
            <li className="pl-1 [&>p]:my-0 [&>p]:inline">{children}</li>
          ),
          h1: ({ children }) => (
            <h1 className="mb-4 mt-6 text-ui-xl font-semibold">{children}</h1>
          ),
          h2: ({ children }) => (
            <h2 className="mb-4 mt-6 text-ui-lg font-semibold">{children}</h2>
          ),
          h3: ({ children }) => (
            <h3 className="mb-4 mt-6 text-ui-base font-semibold">{children}</h3>
          ),
          h4: ({ children }) => (
            <h4 className="mb-4 mt-6 text-ui-base font-semibold">{children}</h4>
          ),
          h5: ({ children }) => (
            <h5 className="mb-4 mt-6 text-ui-base font-medium">{children}</h5>
          ),
          h6: ({ children }) => (
            <h6 className="mb-4 mt-6 text-ui-base font-normal">{children}</h6>
          ),
          blockquote: ({ children }) => (
            <blockquote className="my-4 border-l-2 border-border pl-3 text-foreground-subtle [&_p+p]:mt-2 [&_p]:my-0">
              {children}
            </blockquote>
          ),
          code: ({ className, children }) => {
            const text = String(children ?? "")
            const isFenced = Boolean(className?.includes("language-")) || text.includes("\n")
            if (isFenced) {
              return <code className={cn("font-mono text-ui-sm", className)}>{children}</code>
            }
            return <code className="rounded bg-tag px-1 py-0.5 font-mono text-ui-sm">{children}</code>
          },
          pre: ({ children }) => (
            <pre className="my-3 overflow-x-auto rounded-lg border border-border bg-surface p-3 font-mono text-ui-sm leading-5">
              {children}
            </pre>
          ),
          table: ({ children }) => (
            <div className="my-3 w-full overflow-x-auto">
              <table className="w-full border-collapse text-ui-base">{children}</table>
            </div>
          ),
          th: ({ children }) => (
            <th className="border border-border px-2 py-1 text-left font-medium text-foreground">
              {children}
            </th>
          ),
          td: ({ children }) => (
            <td className="border border-border px-2 py-1 align-top">{children}</td>
          ),
          hr: () => <hr className="my-4 border-border" />,
          img: ({ src, alt }) => (
            <img src={src} alt={alt ?? ""} className="my-3 max-w-full rounded-lg" />
          ),
        }}
      >
        {children}
      </ReactMarkdown>
    </div>
  )
}
