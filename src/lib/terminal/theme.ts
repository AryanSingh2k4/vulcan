import type { ITheme } from "@xterm/xterm"

function cssToken(name: string, fallback: string): string {
  if (typeof window === "undefined") return fallback
  const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim()
  return value || fallback
}

/** Builds an xterm theme from the app's CSS design tokens. */
export function terminalTheme(): ITheme {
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
