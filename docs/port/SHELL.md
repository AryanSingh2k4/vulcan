# Workspace shell — UI spec

Sources: reference UI `packages/ui/src/app-shell/WorkspaceShellLayout.tsx`,
`workspaceShellWindowChrome.ts`, `DesktopWindowFrame.tsx`,
`DesktopTopOverlay.tsx`, `WorkspaceHeader.tsx`, `styles.css`.

## Geometry (Windows desktop)

| Item | Value |
| --- | --- |
| Window root | `bg-background-win-alt` (`#2b2b2b` dark / `#ececee` light) |
| Default window | 1440x820 logical, min 1080x700, centered; fits 1080p at 125% |
| Sidebar | 264px default and min, max 50% of the shell |
| Content inset | `pr-1.5 pb-1.5` (6px) plus a 6px top gap |
| Panel radius | 6px (`--workspace-panel-radius`) |
| Resize handle inset | 12px (`--workspace-resize-handle-inset`) |
| Conversation frame | 0.5px border, `bg-background`, `shadow-xs` |
| Side pane frame | 0.5px border, 480px default, min 240px |
| Terminal | 30% default, min 140px, max 50%, 1px top border |
| Header | 48px, `border-b border-border/50`, 8px padding |
| Window chrome | Native Windows title bar (`decorations: true`); no custom caption buttons |

## Composition

```
root (h-dvh, bg-background-win-alt)
└─ Group horizontal
   ├─ Panel sidebar 264px        → Sidebar (no panel chrome)
   ├─ Separator w-1
   └─ Panel content (6px inset)
      ├─ 6px top gap
      └─ Group horizontal
         ├─ Panel conversation-column (min 360px)
         │  └─ Group vertical
         │     ├─ Panel conversation (min 35%) → 0.5px frame + header + chat
         │     └─ Separator + Panel terminal (optional)
         └─ Separator + Panel side-pane (480px, optional)
```

## Top overlay

`absolute left-0 top-1.5 z-20 h-14 w-fit`, width pinned to the sidebar width
when open. Inner row 48px, `pl-3`, 4px gaps, each action a 28px ghost button.
Contents: brand mark that cross-fades to the panel toggle on hover, back,
forward, and a New-task button that expands only when the sidebar is hidden.

## Header

Left: open-workspace-folder button, status dot, task title, agent label, and the
real git branch with a dirty marker. Right: terminal toggle (`Ctrl+J`) and
side-pane toggle (`Ctrl+Alt+B`). The native Windows title bar supplies
minimize/maximize/close, so the header carries no caption buttons and no drag
region.

Choosing a folder with **Open workspace folder** restarts the private engine in
that project; the selection is remembered across launches.

## Shortcuts

`Ctrl+B` sidebar, `Ctrl+J` terminal, `Ctrl+Alt+B` side pane, `Ctrl+O` open
workspace folder, `Ctrl+1..5` plan/changes/terminal/browser/files, `Ctrl+M` next
model, `Ctrl+K` command palette, `Ctrl+,` settings, `Ctrl+[` / `Ctrl+]` task
history, `Ctrl+N` new task, `Ctrl+Shift+N` Needs you.
