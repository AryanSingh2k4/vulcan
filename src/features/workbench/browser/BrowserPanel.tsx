import { ArrowLeft, ArrowRight, ExternalLink, Globe2, RefreshCw } from "lucide-react"
import { useEffect, useMemo, useRef, useState } from "react"
import { Tooltip } from "../../../components/ui/tooltip"
import {
  boundsFromRect,
  browserErrorMessage,
  canUseNativeBrowser,
  hideNativeBrowser,
  isUsableBounds,
  sameBounds,
  setNativeBrowserBounds,
  showNativeBrowser,
  type BrowserBounds,
} from "../../../lib/browser/native"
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

/**
 * URL history survives the panel unmounting (tab switch, side-pane close), so
 * reopening the browser returns to the page instead of an empty address bar.
 */
const remembered: { history: string[]; index: number } = { history: [], index: -1 }

export function BrowserPanel() {
  const native = canUseNativeBrowser()
  const [history, setHistory] = useState<string[]>(() => remembered.history)
  const [index, setIndex] = useState(() => remembered.index)
  const [draft, setDraft] = useState(() =>
    remembered.index >= 0 ? (remembered.history[remembered.index] ?? "") : "",
  )
  const [reloadKey, setReloadKey] = useState(0)
  const [error, setError] = useState<string | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const contentRef = useRef<HTMLDivElement>(null)
  const shownRef = useRef<string | null>(null)

  const current = index >= 0 ? history[index] : null
  const canGoBack = index > 0
  const canGoForward = index >= 0 && index < history.length - 1

  const suggestions = useMemo(
    () => ["http://localhost:3000", "http://localhost:8080", "http://localhost:1420"],
    [],
  )

  // Create the native child webview on first navigation and re-navigate on
  // reload/back/forward. In a plain browser preview there is no webview and
  // the iframe below is used instead.
  useEffect(() => {
    if (!native) return

    if (!current) {
      void hideNativeBrowser().catch((reason: unknown) => {
        setError(browserErrorMessage(reason))
      })
      return
    }

    const element = contentRef.current
    if (!element) return

    const signature = `${reloadKey}:${current}`
    // Skip a duplicate navigate for a page that is already showing.
    if (shownRef.current === signature) return

    const bounds = boundsFromRect(element.getBoundingClientRect())
    let cancelled = false

    void showNativeBrowser(current, bounds).then(
      () => {
        if (cancelled) return
        shownRef.current = signature
        setError(null)
      },
      (reason: unknown) => {
        if (cancelled) return
        shownRef.current = null
        // Don't leave the previous page visible under the new URL.
        void hideNativeBrowser().catch(() => {})
        setError(browserErrorMessage(reason))
      },
    )

    return () => {
      cancelled = true
    }
  }, [native, current, reloadKey])

  // Keep the webview over the content area as the pane or window resizes.
  useEffect(() => {
    if (!native || !current) return
    const element = contentRef.current
    if (!element) return

    let active = true
    let frame = 0
    let last: BrowserBounds | null = null

    const measure = () => {
      if (!active) return
      const bounds = boundsFromRect(element.getBoundingClientRect())
      if (!isUsableBounds(bounds)) return
      if (last && sameBounds(last, bounds)) return
      last = bounds
      void setNativeBrowserBounds(bounds).catch((reason: unknown) => {
        if (!active) return
        setError(browserErrorMessage(reason))
      })
    }

    // Coalesce resize/scroll bursts into one measurement per frame.
    const schedule = () => {
      if (frame !== 0) return
      frame = window.requestAnimationFrame(() => {
        frame = 0
        measure()
      })
    }

    const observer = new ResizeObserver(schedule)
    observer.observe(element)
    window.addEventListener("resize", schedule)
    // The pane can move without resizing when surrounding panes scroll.
    window.addEventListener("scroll", schedule, true)

    schedule()

    return () => {
      active = false
      observer.disconnect()
      window.removeEventListener("resize", schedule)
      window.removeEventListener("scroll", schedule, true)
      if (frame !== 0) {
        window.cancelAnimationFrame(frame)
        frame = 0
      }
    }
  }, [native, current])

  // Hide rather than close, so switching tabs keeps the page alive.
  useEffect(() => {
    if (!native) return
    return () => {
      void hideNativeBrowser().catch(() => {})
    }
  }, [native])

  function navigate(input: string) {
    const url = normalizeUrl(input)
    if (!url) return
    const nextHistory = [...history.slice(0, index + 1), url]
    const nextIndex = nextHistory.length - 1
    remembered.history = nextHistory
    remembered.index = nextIndex
    setHistory(nextHistory)
    setIndex(nextIndex)
    setDraft(url)
    setError(null)
    setReloadKey((value) => value + 1)
  }

  function goBack() {
    if (!canGoBack) return
    const nextIndex = index - 1
    remembered.index = nextIndex
    setIndex(nextIndex)
    setDraft(history[nextIndex])
    setError(null)
    setReloadKey((value) => value + 1)
  }

  function goForward() {
    if (!canGoForward) return
    const nextIndex = index + 1
    remembered.index = nextIndex
    setIndex(nextIndex)
    setDraft(history[nextIndex])
    setError(null)
    setReloadKey((value) => value + 1)
  }

  function reload() {
    if (!current) return
    setError(null)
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
            onClick={reload}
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
          native ? (
            // The native child webview is positioned over this empty area.
            <div ref={contentRef} className="h-full w-full bg-background" />
          ) : (
            <iframe
              key={`${reloadKey}:${current}`}
              src={current}
              title="Browser"
              sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-downloads allow-modals"
              referrerPolicy="no-referrer"
              className="h-full w-full border-0 bg-white"
            />
          )
        ) : (
          <div className="flex h-full flex-col items-center justify-center px-6 text-center">
            <Globe2 className="size-10 text-foreground-subtlest" />
            <h2 className="mt-3 text-ui-lg font-medium text-foreground">Browser</h2>
            <p className="mt-1 max-w-sm text-ui-sm leading-5 text-foreground-subtle">
              {native
                ? "Enter a URL above to open it in the embedded browser. Local dev servers and production sites both render here."
                : "Enter a URL above to preview an app or page. In this browser preview, sites that block embedding open in your system browser."}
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
        role="status"
        aria-live="polite"
        className={cn(
          "flex h-7 shrink-0 items-center justify-between gap-2 border-t border-border/50 px-3 text-ui-xs text-foreground-subtlest",
          !current && "hidden",
        )}
      >
        {error ? (
          <span className="truncate text-destructive" title={error}>
            {error}
          </span>
        ) : (
          <span className="truncate font-mono">{current}</span>
        )}
        <button
          type="button"
          onClick={reload}
          className="shrink-0 hover:text-foreground"
        >
          Reload preview
        </button>
      </div>
    </div>
  )
}
