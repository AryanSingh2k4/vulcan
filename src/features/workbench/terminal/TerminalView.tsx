import "@xterm/xterm/css/xterm.css"
import { FitAddon } from "@xterm/addon-fit"
import { Terminal } from "@xterm/xterm"
import { useEffect, useRef, useState } from "react"
import type { ITheme } from "@xterm/xterm"
import { useVulcanStore } from "../../../lib/store/useVulcanStore"
import {
  ptyConnectTicket,
  ptyConnectUrl,
  ptyCreate,
  ptyRemove,
  ptyUpdateSize,
} from "../../../lib/terminal/pty"

function cssToken(name: string, fallback: string): string {
  if (typeof window === "undefined") return fallback
  const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim()
  return value || fallback
}

function terminalTheme(): ITheme {
  return {
    background: cssToken("--color-terminal-bg", "#161616"),
    foreground: cssToken("--color-terminal-fg", "#f5f5f5"),
    cursor: cssToken("--color-terminal-cursor", "#f8f8f8"),
    cursorAccent: cssToken("--color-terminal-cursor-accent", "#161616"),
    selectionBackground: cssToken("--color-terminal-selection", "rgba(64,153,255,0.28)"),
    black: cssToken("--color-terminal-black", "#363636"),
    red: cssToken("--color-terminal-red", "#ff5c5c"),
    green: cssToken("--color-terminal-green", "#46bf72"),
    yellow: cssToken("--color-terminal-yellow", "#ff8a30"),
    blue: cssToken("--color-terminal-blue", "#4099ff"),
    magenta: cssToken("--color-terminal-magenta", "#7b5ce5"),
    cyan: cssToken("--color-terminal-cyan", "#42c8c8"),
    white: cssToken("--color-terminal-white", "#adadad"),
    brightBlack: cssToken("--color-terminal-bright-black", "#747474"),
    brightRed: cssToken("--color-terminal-bright-red", "#ff9999"),
    brightGreen: cssToken("--color-terminal-bright-green", "#87d9a4"),
    brightYellow: cssToken("--color-terminal-bright-yellow", "#ffb26b"),
    brightBlue: cssToken("--color-terminal-bright-blue", "#80beff"),
    brightMagenta: cssToken("--color-terminal-bright-magenta", "#a888f2"),
    brightCyan: cssToken("--color-terminal-bright-cyan", "#8ee5e5"),
    brightWhite: cssToken("--color-terminal-bright-white", "#f8f8f8"),
  }
}

export function TerminalView({ cwd }: { cwd: string }) {
  const engine = useVulcanStore((state) => state.engine)
  const hostRef = useRef<HTMLDivElement>(null)
  const [error, setError] = useState<string | null>(null)
  const [connecting, setConnecting] = useState(true)

  useEffect(() => {
    const host = hostRef.current
    if (!host) return
    if (!engine.connected || !engine.baseUrl) {
      setConnecting(false)
      setError("Connect the engine to start a terminal.")
      return
    }

    let cancelled = false
    let ptyID: string | null = null
    let socket: WebSocket | null = null
    let cursor: number | undefined
    let resizeTimer: number | undefined
    let lastSent = { rows: 0, cols: 0 }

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
    term.open(host)
    fit.fit()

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

    async function connect() {
      try {
        const pty = await ptyCreate(engine, cwd, { rows: term.rows, cols: term.cols })
        if (cancelled) {
          void ptyRemove(engine, cwd, pty.id).catch(() => undefined)
          return
        }
        ptyID = pty.id

        const ticket = await ptyConnectTicket(engine, cwd, pty.id)
        if (cancelled) return

        const ws = new WebSocket(ptyConnectUrl(engine, cwd, pty.id, ticket.ticket, cursor))
        ws.binaryType = "arraybuffer"
        socket = ws

        ws.onmessage = (message) => {
          if (typeof message.data === "string") {
            term.write(message.data)
            return
          }
          const bytes = new Uint8Array(message.data as ArrayBuffer)
          if (bytes[0] === 0) {
            try {
              const meta = JSON.parse(new TextDecoder().decode(bytes.subarray(1))) as {
                cursor?: number
              }
              if (typeof meta.cursor === "number") cursor = meta.cursor
            } catch {
              // Ignore malformed cursor frames.
            }
            return
          }
          term.write(bytes)
        }

        ws.onopen = () => {
          if (!cancelled) {
            setConnecting(false)
            setError(null)
            fit.fit()
            if (term.rows !== lastSent.rows || term.cols !== lastSent.cols) {
              lastSent = { rows: term.rows, cols: term.cols }
              void ptyUpdateSize(engine, cwd, pty.id, lastSent).catch(() => undefined)
            }
          }
        }

        ws.onerror = () => {
          if (!cancelled) setError("Terminal connection failed.")
        }

        ws.onclose = (event) => {
          if (cancelled) return
          if (event.code === 4404) {
            setError(event.reason || "Session exited.")
            return
          }
          if (event.code === 1000) {
            term.write("\r\n[Process exited]\r\n")
            setError(null)
            return
          }
          term.write("\r\n[Disconnected]\r\n")
        }

        term.onData((data) => {
          if (ws.readyState === WebSocket.OPEN) ws.send(data)
        })
      } catch (cause) {
        if (!cancelled) {
          setConnecting(false)
          setError(cause instanceof Error ? cause.message : String(cause))
        }
      }
    }

    void connect()

    const observer = new ResizeObserver(() => {
      if (host.clientWidth === 0 || host.clientHeight === 0) return
      window.requestAnimationFrame(() => {
        if (cancelled) return
        fit.fit()
        const rows = term.rows
        const cols = term.cols
        if (rows === lastSent.rows && cols === lastSent.cols) return
        lastSent = { rows, cols }
        window.clearTimeout(resizeTimer)
        resizeTimer = window.setTimeout(() => {
          if (ptyID && !cancelled) {
            void ptyUpdateSize(engine, cwd, ptyID, { rows, cols }).catch(() => undefined)
          }
        }, 100)
      })
    })
    observer.observe(host)

    return () => {
      cancelled = true
      observer.disconnect()
      window.clearTimeout(resizeTimer)
      socket?.close(1000)
      if (ptyID) void ptyRemove(engine, cwd, ptyID).catch(() => undefined)
      term.dispose()
    }
  }, [engine.connected, engine.baseUrl, engine.password, cwd])

  return (
    <div className="relative h-full min-h-0 w-full overflow-hidden bg-terminal">
      <div ref={hostRef} className="terminal-xterm-shell h-full min-h-0 w-full overflow-hidden px-3 py-2" />
      {connecting ? (
        <div className="pointer-events-none absolute inset-0 grid place-items-center bg-terminal/60">
          <span className="text-ui-sm text-foreground-subtle">Starting terminal…</span>
        </div>
      ) : null}
      {error ? (
        <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-destructive/10 px-3 py-2 text-ui-sm text-destructive">
          {error}
        </div>
      ) : null}
    </div>
  )
}
