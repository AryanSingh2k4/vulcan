# Workspace shell — ZCode port

Sources: `ZCode/packages/ui/src/app-shell/WorkspaceShellLayout.tsx`,
`workspaceShellWindowChrome.ts`, `DesktopWindowFrame.tsx`,
`DesktopTopOverlay.tsx`, `WorkspaceHeader.tsx`, `styles.css`.

## Geometry (Windows desktop)

| Item | Value |
| --- | --- |
| Window root | `bg-background-win-alt` (`#2b2b2b` dark / `#ececee` light) |
| Sidebar | 264px default and min, max 50% of the shell |
| Content inset | `pr-1.5 pb-1.5` (6px) plus a 6px top drag strip |
| Panel radius | 6px (`--workspace-panel-radius`) |
| Resize handle inset | 12px (`--workspace-resize-handle-inset`) |
| Conversation frame | 0.5px border, `bg-background`, `shadow-xs` |
| Side pane frame | 0.5px border, 480px default, min 240px |
| Terminal | 30% default, min 140px, max 50%, 1px top border |
| Header | 48px, `border-b border-border/50`, 8px padding |
| Window controls | 3 x 28px, right end of the header (or side-pane tab bar) |

## Composition

```
root (h-dvh, bg-background-win-alt)
└─ Group horizontal
   ├─ Panel sidebar 264px        → Sidebar (no panel chrome)
   ├─ Separator w-1
   └─ Panel content (6px inset)
      ├─ 6px drag strip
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

Drag region; left: workspace icon, status dot, task title, agent label; right:
terminal toggle (`Ctrl+J`), side-pane toggle (`Ctrl+Alt+B`), window controls.

## Shortcuts

`Ctrl+B` sidebar, `Ctrl+J` terminal, `Ctrl+Alt+B` side pane, `Ctrl+K`
command palette, `Ctrl+,` settings, `Ctrl+[` / `Ctrl+]` task history.
