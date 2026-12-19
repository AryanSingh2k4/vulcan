# Files — workspace tree on OpenCode filesystem APIs

Sources: reference UI `packages/ui/src/workspace-file-tree/*`, `PreviewPane.tsx`,
`components/ui/code-viewer.tsx`;
`opencode/packages/protocol/src/groups/fs.ts`,
`opencode/packages/server/src/handlers/fs.ts`.

## Tree

- Row: `h-7`, `rounded-lg`, `gap-1.5`, `pr-2`,
  `pl-[calc(var(--workspace-file-tree-depth)*0.75rem+0.5rem)]`.
- Directory chevron in a 16px slot, 12px glyph, rotates 90 degrees when open.
- Files get a 16px leading slot so names align with directories.
- Hierarchy guide: absolute `left-2.5`, 12px pitch `repeating-linear-gradient`,
  width `depth * 0.75rem`.
- Selection is a border (`border-input-border-focused`), not a fill.
- Git letters `M/A/D/R/U` in `text-git-*`, `font-mono font-bold`; directory
  aggregate dot `size-1.5 rounded-full bg-git-*`.
- Keyboard: Enter open/toggle, Right expand, Left collapse, Up/Down move.
- Lazy per-directory loading with a Map cache and per-directory request
  version guards.

## Viewer

- 40px breadcrumb header: root leaf, chevrons, file name.
- Text: 12px mono, line numbers, horizontal scroll, 512 KiB cap with a
  `bg-warning/30` partial banner.
- Images: object URL from the raw bytes.
- Empty/binary/too-large/error states in `text-ui-base text-foreground-subtle`.

## OpenCode API

```
GET  /api/fs/list?location[directory]=<root>&path=<dir>
     -> { data: [{ path, type: "file" | "directory" }] }   (directories keep a trailing separator)
GET  /api/fs/read/<url-encoded relative path>?location[directory]=<root>  -> bytes
GET  /api/vcs/status?location[directory]=<root>
     -> { data: [{ file, additions, deletions, status: "added"|"deleted"|"modified" }] }
```

All requests use Basic auth (`opencode:<engine password>`) against the private
engine on port 4319.
