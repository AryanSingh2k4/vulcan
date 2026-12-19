import { Check, Copy } from "lucide-react"
import { useState } from "react"
import { cn } from "../lib/cn"

export function CodeBlock({
  code,
  label,
  className,
}: {
  code: string
  label?: string
  className?: string
}) {
  const [copied, setCopied] = useState(false)

  async function copy() {
    try {
      await navigator.clipboard.writeText(code)
    } catch {
      const area = document.createElement("textarea")
      area.value = code
      area.style.position = "fixed"
      area.style.opacity = "0"
      document.body.appendChild(area)
      area.select()
      document.execCommand("copy")
      area.remove()
    }
    setCopied(true)
    window.setTimeout(() => setCopied(false), 1600)
  }

  return (
    <div className={cn("code-block", className)}>
      {label ? (
        <div className="flex items-center justify-between border-b border-line px-4 py-2 font-mono text-[10.5px] uppercase tracking-[0.14em] text-faint">
          {label}
        </div>
      ) : null}
      <pre>
        <code>{code}</code>
      </pre>
      <button type="button" className="code-copy" onClick={() => void copy()} aria-label="Copy code">
        {copied ? <Check className="size-3 text-mint" /> : <Copy className="size-3" />}
        {copied ? "Copied" : "Copy"}
      </button>
    </div>
  )
}
