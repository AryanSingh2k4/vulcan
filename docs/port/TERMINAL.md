# Terminal — ZCode UI on the OpenCode PTY

Sources: `ZCode/packages/ui/src/terminal/*`,
`app-shell/AnimatedTerminalPanel.tsx`, `Terminal.tsx`;
`opencode/packages/protocol/src/groups/pty.ts`,
`opencode/packages/server/src/handlers/pty.ts`.

## UI

- Bottom panel in the conversation column, 30% default, `min 140px`, `max 50%`.
- Frame: 0.5px border, 6px radius, `bg-background`; 36px header with
  "Terminal", cwd, and a close button.
- xterm: 13px, platform mono stack, cursor blink, scrollback 5000, colors read
  from `--color-terminal-*` (Zai Dark values). Viewport scrollbar hidden.
- Copy/paste: Ctrl/Cmd+C with selection writes the clipboard; Ctrl/Cmd+V reads
  it and pastes into the terminal.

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
`PUT /api/pty/:id`. On unmount: close socket, `DELETE` the PTY, dispose xterm.
