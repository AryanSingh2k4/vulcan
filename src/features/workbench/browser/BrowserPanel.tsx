import { ArrowLeft, ArrowRight, ExternalLink, Globe2, RefreshCw } from "lucide-react"
import { useMemo, useRef, useState } from "react"
import { Tooltip } from "../../../components/ui/tooltip"
import { inTauri } from "../../../lib/tauri"
import { cn } from "../../../lib/utils"

function normalizeUrl(input: string): string | null {
  const value = input.trim()
  if (!value) return null
  if (/^[a-z][a-z0-9+.-]*:\/\//i.test(value)) return value
  if (value.startsWith("localhost") || value.startsWith("127.0.0.1") || value.startsWith("[")) {
    return `http://${value}`
  }
  return `https://${value}`
}

async function openExternal(url: string) {
  if (inTauri()) {
    const { openUrl } = await import("@tauri-apps/plugin-opener")
    await openUrl(url)
    return
  }
  window.open(url, "_blank", "noopener,noreferrer")
}

const iconButton =
  "grid size-7 shrink-0 place-items-center rounded-lg text-foreground-subtle transition-colors enabled:hover:bg-hover enabled:hover:text-foreground disabled:pointer-events-none disabled:opacity-40"

export function BrowserPanel() {
  const [history, setHistory] = useState<string[]>([])
  const [index, setIndex] = useState(-1)
  const [draft, setDraft] = useState("")
  const [reloadKey, setReloadKey] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)

  const current = index >= 0 ? history[index] : null
  const canGoBack = index > 0
  const canGoForward = index >= 0 && index < history.length - 1

  const suggestions = useMemo(
    () => ["http://localhost:3000", "http://localhost:8080", "http://localhost:1420"],
    [],
  )

  function navigate(input: string) {
    const url = normalizeUrl(input)
    if (!url) return
    setHistory((previous) => [...previous.slice(0, index + 1), url])
    setIndex((previous) => previous + 1)
    setDraft(url)
    setReloadKey((value) => value + 1)
  }

  function goBack() {
    if (!canGoBack) return
    setIndex(index - 1)
    setDraft(history[index - 1])
    setReloadKey((value) => value + 1)
  }

  function goForward() {
    if (!canGoForward) return
    setIndex(index + 1)
    setDraft(history[index + 1])
    setReloadKey((value) => value + 1)
  }

  return (
    <div className="flex h-full min-h-0 flex-col bg-background">
      <form
        className="flex h-12 shrink-0 items-center gap-2 px-3"
        onSubmit={(event) => {
          event.preventDefault()
          navigate(draft)
        }}
      >
        <Tooltip content="Back">
          <button
            type="button"
            aria-label="Back"
            onClick={goBack}
            disabled={!canGoBack}
            className={iconButton}
          >
            <ArrowLeft className="size-4" />
          </button>
        </Tooltip>
        <Tooltip content="Forward">
          <button
            type="button"
            aria-label="Forward"
            onClick={goForward}
            disabled={!canGoForward}
            className={iconButton}
          >
            <ArrowRight className="size-4" />
          </button>
        </Tooltip>
        <Tooltip content="Reload">
          <button
            type="button"
            aria-label="Reload"
            onClick={() => setReloadKey((value) => value + 1)}
            disabled={!current}
            className={iconButton}
          >
            <RefreshCw className="size-4" />
          </button>
        </Tooltip>

        <div className="relative min-w-0 flex-1">
          <Globe2 className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-foreground-subtle" />
          <input
            ref={inputRef}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onFocus={(event) => event.currentTarget.select()}
            placeholder="Enter a URL"
            spellCheck={false}
            className="h-8 w-full rounded-full border border-input-border bg-input pl-9 pr-3 text-left text-ui-base text-foreground outline-none placeholder:text-foreground-subtlest hover:border-input-border-hover focus:border-input-border-focused"
          />
        </div>

        <Tooltip content="Open in browser">
          <button
            type="button"
            aria-label="Open in browser"
            disabled={!current}
            onClick={() => current && void openExternal(current)}
            className={iconButton}
          >
            <ExternalLink className="size-4" />
          </button>
        </Tooltip>
      </form>

      <div className="relative min-h-0 flex-1 overflow-hidden bg-background">
        {current ? (
          <iframe
            key={`${reloadKey}:${current}`}
            src={current}
            title="Browser"
            sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-downloads allow-modals"
            referrerPolicy="no-referrer"
            className="h-full w-full border-0 bg-white"
          />
        ) : (
          <div className="flex h-full flex-col items-center justify-center px-6 text-center">
            <Globe2 className="size-10 text-foreground-subtlest" />
            <h2 className="mt-3 text-ui-lg font-medium text-foreground">Browser</h2>
            <p className="mt-1 max-w-sm text-ui-sm leading-5 text-foreground-subtle">
              Enter a URL above to preview an app or page. Sites that block embedding will open in
              your system browser.
            </p>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-1.5">
              {suggestions.map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  onClick={() => navigate(suggestion)}
                  className="rounded-full border border-border bg-surface px-3 py-1 text-ui-sm text-foreground-subtle transition-colors hover:bg-surface-hover hover:text-foreground"
                >
                  {suggestion.replace("http://", "")}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      <div
        className={cn(
          "flex h-7 shrink-0 items-center justify-between gap-2 border-t border-border/50 px-3 text-ui-xs text-foreground-subtlest",
          !current && "hidden",
        )}
      >
        <span className="truncate font-mono">{current}</span>
        <button
          type="button"
          onClick={() => current && navigate(current)}
          className="shrink-0 hover:text-foreground"
        >
          Reload preview
        </button>
      </div>
    </div>
  )
}
