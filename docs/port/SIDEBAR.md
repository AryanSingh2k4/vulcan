# Sidebar — UI spec

Sources: reference UI `packages/ui/src/project-sidebar/*`, `WorkspaceSidebarFooter.tsx`,
`DesktopTopOverlay.tsx`.

## Structure

```
aside (h-full, bg-sidebar #161616, select-none)
├─ 48px drag strip (top overlay floats above it)
├─ nav flex flex-col gap-1 px-2 py-3
│  ├─ New task row (h-8, rounded-lg, hover:bg-surface-hover, Ctrl+N chip)
│  ├─ Automations (h-8, icon 16px, ghost)
│  ├─ Plugins
│  └─ Needs you (Vulcan core; same row + count chip)
├─ task region border-t border-border/50 pt-3
│  ├─ header: "Task list" (14px medium, subtle) + search + filter (24px)
│  └─ scroll: project rows + task rows
└─ footer px-4 pt-2 pb-4: 32px avatar + 14px semibold name + settings 32px
```

## Rows

- Nav row: `inline-flex h-8 w-full items-center gap-2 rounded-lg px-2.5 text-ui-base`;
  active `bg-selected`, hover `hover:bg-hover`, icon slot 16px.
- Project row: `mx-2 h-8 rounded-lg pr-1`, 16px folder icon, 14px subtle name,
  branch in 12px mono subtlest, chevron revealed on hover.
- Task row: `h-8`, `pl-2.5 pr-1 py-1`, 8px radius, 8px gap.
  Active `bg-selected`; hover `bg-surface-hover`; leading 16px slot holds a
  spinner (running), 6px destructive dot (failed), or nothing; unread is a 7px
  `bg-icon-blue` dot, otherwise a 12px relative timestamp.
- No dividers; rhythm comes from `space-y-0.5` and section gaps.

## Footer

Vulcan brand tile 32px, name `text-ui-base font-semibold` with muted "Local
workspace" line, sidebar hide button 32px and settings gear 32px. The footer
never contains a folder picker: project folder selection lives only on the
new-chat screen (and the offline/no-task screen).
