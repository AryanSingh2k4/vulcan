import { FitAddon } from "@xterm/addon-fit"
import { Terminal } from "@xterm/xterm"
import type { IDisposable } from "@xterm/xterm"
import type { EngineStatus } from "../data/types"
import {
  ptyConnectTicket,
  ptyConnectUrl,
  ptyCreate,
  ptyRemove,
  ptyUpdateSize,
  type PtySize,
} from "./pty"
import { terminalTheme } from "./theme"

export type TerminalTabStatus = "connecting" | "ready" | "error" | "exited"

export interface TerminalTabSnapshot {
  id: string
  title: string
  status: TerminalTabStatus
  error: string | null
}

export interface TerminalSessionSnapshot {
  tabs: TerminalTabSnapshot[]
  activeTabId: string
  /** The view currently displaying this session's active terminal. */
  ownerId: string | null
}

export interface TerminalTabHandle extends TerminalTabSnapshot {
  /** Owned by the manager; re-appended to a host on remount instead of re-opened. */
  container: HTMLDivElement
  term: Terminal
}

interface InternalTab extends TerminalTabHandle {
  fit: FitAddon
  socket: WebSocket | null
  ptyId: string | null
  cursor: number | undefined
  lastSent: PtySize
  resizeTimer: number | undefined
  fitFrame: number
  resizeObserver: ResizeObserver | null
  dataDisposable: IDisposable
  disposed: boolean
}

const DEFAULT_BASE_URL = "http://127.0.0.1:4319"
const OWNER_EMPTY: TerminalSessionSnapshot = { tabs: [], activeTabId: "", ownerId: null }

const sessions = new Map<string, TerminalSession>()

function baseUrlOf(engine: EngineStatus): string {
  return engine.baseUrl ?? DEFAULT_BASE_URL
}

function originOf(baseUrl: string): string {
  try {
    return new URL(baseUrl).origin
  } catch {
    return baseUrl
  }
}

function passwordOf(engine: EngineStatus): string {
  return engine.password ?? ""
}

/**
 * Terminal sessions live outside of React so closing a panel only detaches the
 * xterm container. Buffers, sockets and PTYs survive until a tab is closed or
 * the engine connection changes.
 */
export class TerminalSession {
  readonly key: string
  readonly cwd: string
  readonly baseUrl: string
  readonly password: string
  readonly origin: string
  engine: EngineStatus

  private tabs: InternalTab[] = []
  private activeTabId = ""
  private nextTabNumber = 0
  private listeners = new Set<() => void>()
  private snapshot: TerminalSessionSnapshot = OWNER_EMPTY
  private views = new Set<string>()
  private ownerId: string | null = null
  private disposed = false

  constructor(key: string, engine: EngineStatus, cwd: string) {
    this.key = key
    this.engine = engine
    this.cwd = cwd
    this.baseUrl = baseUrlOf(engine)
    this.password = passwordOf(engine)
    this.origin = originOf(this.baseUrl)
    this.createTab()
  }

  matches(engine: EngineStatus): boolean {
    return this.baseUrl === baseUrlOf(engine) && this.password === passwordOf(engine)
  }

  get isDisposed(): boolean {
    return this.disposed
  }

  updateEngine(engine: EngineStatus): void {
    this.engine = engine
  }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener)
    return () => {
      this.listeners.delete(listener)
    }
  }

  getSnapshot(): TerminalSessionSnapshot {
    return this.snapshot
  }

  getTab(id: string): TerminalTabHandle | null {
    return this.findTab(id)
  }

  registerView(viewId: string): void {
    if (this.disposed) return
    this.views.add(viewId)
    // The most recently mounted surface displays the terminal. The previous
    // owner shows a "Show here" affordance until it reclaims the session.
    this.ownerId = viewId
    this.emit()
  }

  unregisterView(viewId: string): void {
    if (!this.views.delete(viewId)) return
    if (this.ownerId === viewId) {
      const next = this.views.values().next()
      this.ownerId = next.done ? null : next.value
    }
    this.emit()
  }

  claimView(viewId: string): void {
    if (this.disposed || this.ownerId === viewId) return
    this.views.add(viewId)
    this.ownerId = viewId
    this.emit()
  }

  createTab(): TerminalTabHandle {
    if (this.disposed) throw new Error("Terminal session has been disposed.")
    this.nextTabNumber += 1
    const number = this.nextTabNumber
    const id = `terminal-${number}`

    const container = document.createElement("div")
    container.className = "terminal-xterm-shell h-full min-h-0 w-full overflow-hidden px-3 py-2"
    container.style.display = "none"
    container.dataset.terminalTab = id

    const term = new Terminal({
      fontSize: 13,
      fontFamily:
        "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, 'Cascadia Mono', 'JetBrains Mono', monospace",
      cursorBlink: true,
      scrollback: 5000,
      theme: terminalTheme(),
      allowProposedApi: false,
    })
    const fit = new FitAddon()
    term.loadAddon(fit)
    // Open exactly once. Remounts re-append this same container.
    term.open(container)

    term.attachCustomKeyEventHandler((event) => {
      if (event.type !== "keydown") return true
      const mod = event.metaKey || event.ctrlKey
      if (mod && event.key.toLowerCase() === "c" && term.hasSelection()) {
        void navigator.clipboard.writeText(term.getSelection())
        return false
      }
      if (mod && event.key.toLowerCase() === "v") {
        event.preventDefault()
        void navigator.clipboard.readText().then((text) => {
          if (text) term.paste(text)
        })
        return false
      }
      return true
    })

    const tab: InternalTab = {
      id,
      title: `Terminal ${number}`,
      status: "connecting",
      error: null,
      container,
      term,
      fit,
      socket: null,
      ptyId: null,
      cursor: undefined,
      lastSent: { rows: term.rows, cols: term.cols },
      resizeTimer: undefined,
      fitFrame: 0,
      resizeObserver: null,
      dataDisposable: term.onData((data) => {
        if (tab.socket?.readyState === WebSocket.OPEN) tab.socket.send(data)
      }),
      disposed: false,
    }

    // A detached container reports a 0x0 box. Re-attaching it or resizing the
    // panel fires this observer, which re-fits and updates the PTY size.
    const observer = new ResizeObserver(() => this.scheduleFit(tab))
    observer.observe(container)
    tab.resizeObserver = observer

    this.tabs.push(tab)
    this.activeTabId = id
    this.connectTab(tab)
    this.emit()
    return tab
  }

  closeTab(id: string): void {
    const tab = this.findTab(id)
    if (!tab) return
    const index = this.tabs.indexOf(tab)
    this.disposeTab(tab, index)
    // Never leave the view without a terminal; closing the last tab starts a
    // fresh shell instead of presenting an empty panel.
    if (this.tabs.length === 0) {
      this.createTab()
      return
    }
    this.emit()
  }

  setActiveTab(id: string): void {
    if (!this.findTab(id) || this.activeTabId === id) return
    this.activeTabId = id
    this.emit()
  }

  focusTab(id: string): void {
    this.findTab(id)?.term.focus()
  }

  attachTab(id: string, host: HTMLElement): void {
    const tab = this.findTab(id)
    if (!tab) return
    if (tab.container.parentElement !== host) host.replaceChildren(tab.container)
    tab.container.style.display = "block"
    this.scheduleFit(tab)
  }

  dispose(): void {
    if (this.disposed) return
    this.disposed = true
    for (const tab of [...this.tabs]) {
      const index = this.tabs.indexOf(tab)
      this.disposeTab(tab, index)
    }
    this.tabs = []
    this.listeners.clear()
    this.views.clear()
    this.ownerId = null
    this.snapshot = OWNER_EMPTY
  }

  private findTab(id: string): InternalTab | null {
    if (this.disposed) return null
    return this.tabs.find((tab) => tab.id === id) ?? null
  }

  private emit(): void {
    if (this.disposed) return
    const tabs = this.tabs.map<TerminalTabSnapshot>((tab) => ({
      id: tab.id,
      title: tab.title,
      status: tab.status,
      error: tab.error,
    }))
    this.snapshot = { tabs, activeTabId: this.activeTabId, ownerId: this.ownerId }
    for (const listener of this.listeners) listener()
  }

  private fit(tab: InternalTab): boolean {
    if (tab.disposed || tab.container.style.display === "none") return false
    if (tab.container.clientWidth === 0 || tab.container.clientHeight === 0) return false
    let dimensions: ReturnType<FitAddon["proposeDimensions"]>
    try {
      dimensions = tab.fit.proposeDimensions()
    } catch {
      return false
    }
    if (!dimensions) return false
    try {
      tab.fit.fit()
    } catch {
      return false
    }
    this.queueResize(tab)
    return true
  }

  /**
   * Fitting can fail while the container is still being attached (xterm has
   * not measured its character size yet). Retry for a few frames until the
   * geometry is usable; ResizeObserver will also call this on later changes.
   */
  private scheduleFit(tab: InternalTab, attempts = 4): void {
    if (!this.canUseTab(tab)) return
    window.cancelAnimationFrame(tab.fitFrame)
    tab.fitFrame = window.requestAnimationFrame(() => {
      if (!this.canUseTab(tab)) return
      if (this.fit(tab)) return
      if (attempts > 1) this.scheduleFit(tab, attempts - 1)
    })
  }

  private queueResize(tab: InternalTab): void {
    const rows = tab.term.rows
    const cols = tab.term.cols
    if (rows === tab.lastSent.rows && cols === tab.lastSent.cols) return
    window.clearTimeout(tab.resizeTimer)
    tab.resizeTimer = window.setTimeout(() => {
      if (tab.disposed || !tab.ptyId) return
      if (rows === tab.lastSent.rows && cols === tab.lastSent.cols) return
      tab.lastSent = { rows, cols }
      void ptyUpdateSize(this.engine, this.cwd, tab.ptyId, { rows, cols }).catch(() => undefined)
    }, 100)
  }

  private canUseTab(tab: InternalTab): boolean {
    return !this.disposed && !tab.disposed && this.tabs.includes(tab)
  }

  private connectTab(tab: InternalTab): void {
    const engine = this.engine
    const cwd = this.cwd

    void (async () => {
      try {
        const size: PtySize = {
          rows: Math.max(2, tab.term.rows),
          cols: Math.max(2, tab.term.cols),
        }
        const pty = await ptyCreate(engine, cwd, size)
        if (!this.canUseTab(tab)) {
          void ptyRemove(engine, cwd, pty.id).catch(() => undefined)
          return
        }
        tab.ptyId = pty.id
        tab.lastSent = size

        const ticket = await ptyConnectTicket(engine, cwd, pty.id)
        if (!this.canUseTab(tab)) {
          void ptyRemove(engine, cwd, pty.id).catch(() => undefined)
          return
        }

        const ws = new WebSocket(ptyConnectUrl(engine, cwd, pty.id, ticket.ticket, tab.cursor))
        ws.binaryType = "arraybuffer"
        tab.socket = ws

        ws.onmessage = (message) => {
          if (!this.canUseTab(tab)) return
          if (typeof message.data === "string") {
            tab.term.write(message.data)
            return
          }
          const bytes = new Uint8Array(message.data as ArrayBuffer)
          if (bytes[0] === 0) {
            try {
              const meta = JSON.parse(new TextDecoder().decode(bytes.subarray(1))) as {
                cursor?: number
              }
              if (typeof meta.cursor === "number") tab.cursor = meta.cursor
            } catch {
              // Ignore malformed cursor frames.
            }
            return
          }
          tab.term.write(bytes)
        }

        ws.onopen = () => {
          if (!this.canUseTab(tab) || tab.socket !== ws) return
          tab.status = "ready"
          tab.error = null
          this.emit()
          this.scheduleFit(tab)
        }

        ws.onerror = () => {
          if (!this.canUseTab(tab)) return
          tab.status = "error"
          tab.error = "Terminal connection failed."
          this.emit()
        }

        ws.onclose = (event) => {
          if (!this.canUseTab(tab)) return
          if (tab.socket === ws) tab.socket = null
          if (event.code === 4404) {
            tab.status = "error"
            tab.error = event.reason || "Session exited."
          } else if (event.code === 1000) {
            tab.status = "exited"
            tab.error = null
            tab.term.write("\r\n[Process exited]\r\n")
          } else {
            tab.status = "error"
            tab.error = "Terminal disconnected."
            tab.term.write("\r\n[Disconnected]\r\n")
          }
          this.emit()
        }
      } catch (cause) {
        if (!this.canUseTab(tab)) return
        tab.status = "error"
        tab.error = cause instanceof Error ? cause.message : String(cause)
        this.emit()
      }
    })()
  }

  private disposeTab(tab: InternalTab, index: number): void {
    if (tab.disposed) return
    tab.disposed = true
    this.tabs.splice(index, 1)
    window.clearTimeout(tab.resizeTimer)
    window.cancelAnimationFrame(tab.fitFrame)
    tab.resizeObserver?.disconnect()
    tab.resizeObserver = null
    tab.dataDisposable.dispose()
    try {
      tab.socket?.close(1000)
    } catch {
      // Socket may already be closed.
    }
    tab.socket = null
    if (tab.ptyId) {
      const ptyId = tab.ptyId
      tab.ptyId = null
      void ptyRemove(this.engine, this.cwd, ptyId).catch(() => undefined)
    }
    tab.term.dispose()
    tab.container.remove()

    if (this.activeTabId === tab.id) {
      const next = this.tabs[index] ?? this.tabs[index - 1] ?? null
      this.activeTabId = next?.id ?? ""
    }
  }
}

export function ensureTerminalSession(engine: EngineStatus, cwd: string): TerminalSession {
  const baseUrl = baseUrlOf(engine)
  const key = `${originOf(baseUrl)}::${cwd}`
  const existing = sessions.get(key)
  if (existing && !existing.isDisposed && existing.matches(engine)) {
    existing.updateEngine(engine)
    return existing
  }
  if (existing) {
    existing.dispose()
    sessions.delete(key)
  }
  const session = new TerminalSession(key, engine, cwd)
  sessions.set(key, session)
  return session
}

/** Drops sessions that belong to a previous base URL or password. */
export function syncTerminalEngine(engine: EngineStatus): void {
  const baseUrl = baseUrlOf(engine)
  const password = passwordOf(engine)
  for (const [key, session] of sessions) {
    if (session.baseUrl !== baseUrl || session.password !== password) {
      session.dispose()
      sessions.delete(key)
    }
  }
}

export function disposeAllTerminalSessions(): void {
  for (const session of sessions.values()) session.dispose()
  sessions.clear()
}
