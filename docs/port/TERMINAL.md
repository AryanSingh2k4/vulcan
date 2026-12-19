# Terminal — UI on the OpenCode PTY

Sources: reference UI `packages/ui/src/terminal/*`,
`app-shell/AnimatedTerminalPanel.tsx`, `Terminal.tsx`;
`opencode/packages/protocol/src/groups/pty.ts`,
`opencode/packages/server/src/handlers/pty.ts`.

## UI

- Bottom panel in the conversation column, 30% default, `min 140px`, `max 50%`.
- Tabs: 32px tab strip above the terminal; each tab is a real PTY. `+` creates
  a tab, `x` closes that tab (and its PTY). Closing the last tab starts a fresh
  one. The side-pane Terminal tab mounts the same component and shares sessions.
- Frame: 0.5px border, 6px radius, `bg-background`; 36px header with
  "Terminal", cwd, and a close button.
- xterm: 13px, platform mono stack, cursor blink, scrollback 5000, colors read
  from `--color-terminal-*` (Vulcan Dark values). Viewport scrollbar hidden.
- Copy/paste: Ctrl/Cmd+C with selection writes the clipboard; Ctrl/Cmd+V reads
  it and pastes into the terminal.

## Session persistence

Sessions live in `src/lib/terminal/session.ts`, outside React, keyed by engine
origin + cwd. Each tab owns its xterm instance, detached container, socket, PTY
id and replay cursor:

- Closing the panel unmounts the view and removes the container from the DOM;
  it does **not** dispose xterm or `DELETE` the PTY. Reopening re-appends the
  same container and refits, with the buffer and shell intact.
- Disposing happens only when a tab is closed, when the engine origin/password
  changes, or when the engine disconnects.
- If the bottom panel and side pane are both open, the most recently mounted
  view owns the container; the other shows "Terminal is open in another panel"
  with a "Show here" action.

## OpenCode PTY protocol (verified against 2.5.1)

```
POST   /api/pty?location[directory]=<dir>        { cwd, title, size }  -> { data: Pty }
POST   /api/pty/:id/connect-token                 header x-opencode-ticket: 1
                                                  -> { data: { ticket, expires_in } }  (60s, single use)
GET    /api/pty/:id/connect?location[directory]=<dir>&ticket=<t>&cursor=<n>   (WebSocket)
PUT    /api/pty/:id                               { size: { rows, cols } }
DELETE /api/pty/:id
```

Socket frames:

- Text frame: raw terminal output.
- Binary frame starting with `0x00`: UTF-8 JSON `{ cursor }` (replay position).
  Every other binary frame is output bytes.
- Inbound text/binary: raw keystrokes. Resize is **never** sent on the socket.
- Close `4404` = session gone/exited; `1000` = normal process exit.

## Lifecycle

Fit xterm to the container **before** creating the PTY, mint a ticket, connect,
replay from the saved cursor, then stream. On resize: `fit()`, debounce 100ms,
`PUT /api/pty/:id`. On tab close or engine change: close socket, `DELETE` the
PTY, dispose xterm. Component unmount alone keeps everything alive.
