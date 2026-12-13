import "@xterm/xterm/css/xterm.css"
import { Plus, X } from "lucide-react"
import { useEffect, useId, useRef, useState } from "react"
import { useVulcanStore } from "../../../lib/store/useVulcanStore"
import {
  disposeAllTerminalSessions,
  ensureTerminalSession,
  syncTerminalEngine,
  type TerminalSession,
  type TerminalSessionSnapshot,
  type TerminalTabSnapshot,
} from "../../../lib/terminal/session"
import { cn } from "../../../lib/utils"

const EMPTY_SNAPSHOT: TerminalSessionSnapshot = { tabs: [], activeTabId: "", ownerId: null }

function tabStatusLabel(tab: TerminalTabSnapshot): string | null {
  if (tab.status === "connecting") return "Starting…"
  if (tab.status === "error") return tab.error ?? "Failed"
  if (tab.status === "exited") return "Exited"
  return null
}

export function TerminalView({ cwd }: { cwd: string }) {
  const engine = useVulcanStore((state) => state.engine)
  const hostRef = useRef<HTMLDivElement>(null)
  const viewId = useId()
  const [session, setSession] = useState<TerminalSession | null>(null)
  const [snapshot, setSnapshot] = useState<TerminalSessionSnapshot>(EMPTY_SNAPSHOT)

  const usableCwd = cwd.trim() && cwd.trim() !== "~" ? cwd.trim() : ""
  const connected = engine.connected && Boolean(engine.baseUrl)
  const unavailable = !connected
    ? "Connect the engine to use the terminal."
    : !usableCwd
      ? "Open a workspace to use the terminal."
      : null

  useEffect(() => {
    if (!connected) {
      disposeAllTerminalSessions()
      setSession(null)
      setSnapshot(EMPTY_SNAPSHOT)
      return
    }
    if (!usableCwd) {
      setSession(null)
      setSnapshot(EMPTY_SNAPSHOT)
      return
    }

    syncTerminalEngine(engine)
    const next = ensureTerminalSession(engine, usableCwd)
    setSession(next)
    setSnapshot(next.getSnapshot())
    // Terminal sessions are intentionally not disposed here. Closing the panel
    // only detaches the xterm container; the PTY and socket keep running.
  }, [connected, engine.baseUrl, engine.password, usableCwd])

  useEffect(() => {
    if (!session) return
    const update = () => setSnapshot(session.getSnapshot())
    update()
    const unsubscribe = session.subscribe(update)
    session.registerView(viewId)
    return () => {
      session.unregisterView(viewId)
      unsubscribe()
    }
  }, [session, viewId])

  useEffect(() => {
    if (!session || snapshot.ownerId !== viewId) return
    const current = session.getSnapshot()
    const tab = session.getTab(current.activeTabId)
    const host = hostRef.current
    if (!tab || !host) return

    session.attachTab(tab.id, host)
    return () => {
      if (tab.container.parentElement === host) tab.container.remove()
    }
  }, [session, snapshot.activeTabId, snapshot.ownerId, viewId])

  const activeTab = session
    ? snapshot.tabs.find((tab) => tab.id === snapshot.activeTabId)
    : undefined
  const connecting = activeTab?.status === "connecting"
  const error = activeTab?.status === "error" ? activeTab.error : null
  const showingElsewhere = Boolean(session) && snapshot.ownerId !== viewId

  function selectTab(tabId: string) {
    if (!session) return
    session.claimView(viewId)
    session.setActiveTab(tabId)
    window.requestAnimationFrame(() => session.focusTab(tabId))
  }

  function createTab() {
    if (!session) return
    session.claimView(viewId)
    const tab = session.createTab()
    window.requestAnimationFrame(() => session.focusTab(tab.id))
  }

  function closeTab(tabId: string) {
    if (!session) return
    session.closeTab(tabId)
  }

  return (
    <div className="flex h-full min-h-0 w-full flex-col overflow-hidden bg-terminal text-foreground">
      {session ? (
        <div
          role="tablist"
          aria-label="Terminal tabs"
          className="flex h-8 shrink-0 items-center gap-1 overflow-x-auto border-b border-border/50 bg-terminal px-2 scrollbar-none"
        >
          {snapshot.tabs.map((tab) => {
            const active = tab.id === snapshot.activeTabId
            const status = tabStatusLabel(tab)
            return (
              <div
                key={tab.id}
                className={cn(
                  "flex h-6 max-w-44 min-w-0 shrink-0 items-center gap-0.5 rounded-md border border-transparent pl-2 pr-0.5",
                  active
                    ? "bg-selected text-foreground"
                    : "text-foreground-subtle hover:bg-hover hover:text-foreground",
                )}
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={active}
                  tabIndex={active ? 0 : -1}
                  title={status ?? tab.title}
                  onClick={() => selectTab(tab.id)}
                  className="flex min-w-0 items-center gap-1 text-ui-caption font-medium"
                >
                  <span className="truncate">{tab.title}</span>
                  {tab.status === "error" ? (
                    <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-destructive" />
                  ) : null}
                </button>
                <button
                  type="button"
                  aria-label={`Close ${tab.title}`}
                  title={`Close ${tab.title}`}
                  onClick={() => closeTab(tab.id)}
                  className="grid size-4 shrink-0 place-items-center rounded text-foreground-subtle hover:bg-surface-hover hover:text-foreground"
                >
                  <X aria-hidden="true" className="size-3" />
                </button>
              </div>
            )
          })}
          <button
            type="button"
            aria-label="New terminal tab"
            title="New terminal tab"
            onClick={createTab}
            className="ml-0.5 grid size-5 shrink-0 place-items-center rounded-md text-foreground-subtle hover:bg-hover hover:text-foreground"
          >
            <Plus aria-hidden="true" className="size-3.5" />
          </button>
        </div>
      ) : null}

      <div className="relative min-h-0 flex-1">
        <div ref={hostRef} className="absolute inset-0 overflow-hidden" />

        {!session ? (
          <div className="absolute inset-0 grid place-items-center bg-terminal px-6 text-center">
            <span className="max-w-64 text-ui-sm leading-relaxed text-foreground-subtle">
              {unavailable ?? "Starting terminal…"}
            </span>
          </div>
        ) : null}

        {showingElsewhere ? (
          <div className="absolute inset-0 grid place-items-center bg-terminal px-6 text-center">
            <div className="flex flex-col items-center gap-2">
              <span className="text-ui-sm text-foreground-subtle">
                Terminal is open in another panel.
              </span>
              <button
                type="button"
                onClick={() => session?.claimView(viewId)}
                className="rounded-md bg-selected px-2.5 py-1 text-ui-sm font-medium text-foreground hover:bg-hover"
              >
                Show here
              </button>
            </div>
          </div>
        ) : null}

        {connecting && !showingElsewhere ? (
          <div className="pointer-events-none absolute inset-0 grid place-items-center bg-terminal/60">
            <span className="text-ui-sm text-foreground-subtle">Starting terminal…</span>
          </div>
        ) : null}

        {error && !showingElsewhere ? (
          <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-destructive/10 px-3 py-2 text-ui-sm text-destructive">
            {error}
          </div>
        ) : null}
      </div>
    </div>
  )
}
