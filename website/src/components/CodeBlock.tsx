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
    <div className={cn("mt-5 overflow-hidden rounded-xl border border-line bg-card", className)}>
      <div className="flex items-center justify-between border-b border-line bg-paper px-4 py-2 font-mono text-[11px] text-muted">
        <span>{label ?? "code"}</span>
        <button
          type="button"
          onClick={() => void copy()}
          aria-label="Copy code"
          className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-[11px] text-muted transition-colors hover:bg-paper-2 hover:text-ink"
        >
          {copied ? <Check className="size-3 text-mint" /> : <Copy className="size-3" />}
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <pre className="overflow-x-auto bg-dark px-4 py-4 font-mono text-[13px] leading-[1.7] text-[#e7e2d9]">
        <code>{code}</code>
      </pre>
    </div>
  )
}
