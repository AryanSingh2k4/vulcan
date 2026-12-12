import { useEffect, useRef, useState } from "react"
import { Check, Copy, SquareTerminal } from "lucide-react"
import { Button } from "../../components/ui/button"
import type { TerminalLine } from "../../lib/data/types"
import { cn } from "../../lib/utils"

interface TerminalPanelProps {
  lines: TerminalLine[]
  cwd?: string
}

const lineTone: Record<TerminalLine["type"], string> = {
  command: "text-foreground",
  output: "text-foreground-subtle",
  success: "text-diff-added",
  error: "text-diff-removed",
  muted: "text-foreground-subtlest",
}

export function TerminalPanel({ lines, cwd = "~" }: TerminalPanelProps) {
  const [copied, setCopied] = useState(false)
  const copyTimer = useRef<number | null>(null)

  useEffect(
    () => () => {
      if (copyTimer.current !== null) window.clearTimeout(copyTimer.current)
    },
    [],
  )

  async function handleCopy() {
    const text = lines
      .map((line) => (line.type === "command" ? `$ ${line.content}` : line.content))
      .join("\n")

    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      if (copyTimer.current !== null) window.clearTimeout(copyTimer.current)
      copyTimer.current = window.setTimeout(() => setCopied(false), 1400)
    } catch {
      setCopied(false)
    }
  }

  return (
    <div className="flex h-full flex-col p-3">
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-border bg-terminal">
        <div className="flex h-9 shrink-0 items-center gap-2 border-b border-border bg-panel px-2.5">
          <SquareTerminal aria-hidden="true" className="size-3.5 shrink-0 text-foreground-subtlest" />
          <span className="shrink-0 rounded bg-surface px-1.5 py-0.5 font-mono text-ui-2xs leading-none text-foreground-subtle">
            zsh
          </span>
          <span aria-hidden="true" className="shrink-0 text-ui-2xs text-foreground-subtlest">
            ·
          </span>
          <span
            className="min-w-0 flex-1 truncate font-mono text-ui-xs text-foreground-subtle"
            title={cwd}
          >
            {cwd}
          </span>
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            aria-label={copied ? "Copied terminal output" : "Copy terminal output"}
            onClick={handleCopy}
            disabled={lines.length === 0}
            className="shrink-0 text-foreground-subtle hover:text-foreground"
          >
            {copied ? (
              <Check aria-hidden="true" className="size-3.5 text-success" />
            ) : (
              <Copy aria-hidden="true" className="size-3.5" />
            )}
          </Button>
        </div>

        <div
          role="log"
          aria-label="Terminal output"
          className="min-h-0 flex-1 overflow-auto px-3 py-3 font-mono text-ui-sm leading-5"
        >
          {lines.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center gap-2 px-4 text-center">
              <span className="flex size-9 items-center justify-center rounded-xl border border-border bg-surface text-foreground-subtlest">
                <SquareTerminal aria-hidden="true" className="size-4" />
              </span>
              <p className="text-ui-caption text-foreground-subtle">No output yet</p>
              <p className="text-ui-xs leading-relaxed text-foreground-subtlest">
                Commands run by the agent will stream here.
              </p>
            </div>
          ) : (
            lines.map((line, index) => {
              if (line.type === "command") {
                return (
                  <div key={index} className="flex gap-1.5">
                    <span aria-hidden="true" className="select-none text-brand">
                      ❯
                    </span>
                    <span className="min-w-0 whitespace-pre-wrap break-words text-foreground">
                      {line.content}
                    </span>
                  </div>
                )
              }

              return (
                <div key={index} className={cn("whitespace-pre-wrap break-words pl-4", lineTone[line.type])}>
                  {line.content || "\u00A0"}
                </div>
              )
            })
          )}
        </div>
      </div>
    </div>
  )
}
