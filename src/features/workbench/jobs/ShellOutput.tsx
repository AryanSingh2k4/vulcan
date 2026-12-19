import { useCallback, useEffect, useRef, useState } from "react"
import { RefreshCw } from "lucide-react"
import type { OpenCodeClient } from "@opencode/client"
import { Button } from "../../../components/ui/button"
import { StatusDot } from "../../../components/ui/status-dot"
import { getShellOutput } from "../../../lib/engine/extras"
import { cn } from "../../../lib/utils"

const AUTO_REFRESH_MS = 2000

interface ShellOutputState {
  output: string
  cursor: number
  size: number
  truncated: boolean
}

interface ShellOutputProps {
  id: string
  client: OpenCodeClient
  directory: string | undefined
  shellID: string
  running: boolean
  title: string
}

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

/**
 * Live output viewer for an engine shell job. The engine exposes output only
 * for shells, so this component is mounted exclusively for shell jobs with a
 * `shellID`. While the job is running it polls every 2 seconds and clears the
 * interval when the job finishes or the viewer unmounts.
 */
export function ShellOutput({
  id,
  client,
  directory,
  shellID,
  running,
  title,
}: ShellOutputProps) {
  const [state, setState] = useState<ShellOutputState | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const requestRef = useRef(0)
  const aliveRef = useRef(true)

  useEffect(() => {
    aliveRef.current = true
    return () => {
      aliveRef.current = false
      requestRef.current += 1
    }
  }, [])

  const load = useCallback(
    async (silent = false) => {
      const request = ++requestRef.current
      if (!silent) setLoading(true)
      try {
        const result = await getShellOutput(client, directory, shellID)
        if (!aliveRef.current || request !== requestRef.current) return
        setState({
          output: typeof result?.output === "string" ? result.output : "",
          cursor: typeof result?.cursor === "number" ? result.cursor : 0,
          size: typeof result?.size === "number" ? result.size : 0,
          truncated: Boolean(result?.truncated),
        })
        setError(null)
      } catch (cause) {
        if (!aliveRef.current || request !== requestRef.current) return
        setError(messageOf(cause))
      } finally {
        if (aliveRef.current && request === requestRef.current) {
          setLoading(false)
        }
      }
    },
    [client, directory, shellID],
  )

  useEffect(() => {
    void load()
    if (!running) return
    const timer = window.setInterval(() => {
      void load(true)
    }, AUTO_REFRESH_MS)
    return () => window.clearInterval(timer)
  }, [load, running])

  const hasOutput = Boolean(state && state.output.length > 0)

  return (
    <div
      id={id}
      role="region"
      aria-label={`Shell output for ${title}`}
      className="mt-2 overflow-hidden rounded-lg border border-border bg-background"
    >
      <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 border-b border-border px-2 py-1.5">
        <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5 text-ui-2xs text-foreground-subtlest">
          <span className="font-medium uppercase tracking-wider">Output</span>
          {state ? (
            <span className="font-mono tabular-nums">
              {state.size} {state.size === 1 ? "byte" : "bytes"}
              {state.truncated ? " · truncated" : ""}
            </span>
          ) : null}
          {running ? (
            <span className="inline-flex items-center gap-1 text-info">
              <StatusDot tone="info" pulse />
              Live · refreshes every 2s
            </span>
          ) : null}
        </div>
        <Button
          type="button"
          variant="ghost"
          size="xs"
          disabled={loading}
          onClick={() => void load()}
          aria-label={`Refresh output for ${title}`}
          className="h-5 px-1.5 text-ui-2xs text-foreground-subtle hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-border-focused"
        >
          <RefreshCw
            aria-hidden="true"
            className={cn("size-3", loading && "animate-spin motion-reduce:animate-none")}
          />
          Refresh output
        </Button>
      </div>

      {error ? (
        <div
          role="alert"
          className="flex items-start gap-2 border-b border-border bg-destructive-soft px-2 py-1.5 text-ui-xs text-destructive"
        >
          <span className="min-w-0 flex-1 break-words">
            Could not load shell output: {error}
          </span>
        </div>
      ) : null}

      {hasOutput ? (
        <pre
          aria-label={`Output for ${title}`}
          className="max-h-64 overflow-auto whitespace-pre-wrap break-words px-2.5 py-2 font-mono text-ui-xs leading-relaxed text-foreground"
        >
          {state?.output}
        </pre>
      ) : (
        <p className="px-2.5 py-2 text-ui-xs text-foreground-subtlest">
          {loading ? "Loading output…" : "No output has been reported for this shell yet."}
        </p>
      )}
    </div>
  )
}
