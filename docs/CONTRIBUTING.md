# Contributing to Vulcan

Vulcan is a desktop coding-agent harness built on Tauri 2, React 19,
TypeScript, Vite, and Tailwind CSS 4. The OpenCode engine runs as an isolated
local service; see `docs/ENGINE_ISOLATION.md`.

## Commit messages

Use [Conventional Commits](https://www.conventionalcommits.org/):

```
<type>(<scope>): <subject>

<body>

<footer>
```

Allowed types: `feat`, `fix`, `refactor`, `perf`, `docs`, `test`, `build`,
`ci`, `chore`, `style`, `revert`.

Scopes describe the surface: `shell`, `sidebar`, `composer`, `chat`,
`settings`, `workbench`, `terminal`, `files`, `browser`, `engine`, `store`,
`brand`, `deps`.

Rules:

- Subject in the imperative mood, lower case, no trailing period, max 72 chars.
- One logical change per commit. Do not mix formatting with behaviour.
- Reference the issue or spec in the footer when one exists.
- A commit must leave `npm run typecheck`, `npm run build`, and `cargo check`
  green.

## Branching and review

- `main` is always releasable.
- Feature branches: `feat/<surface>-<short-description>`.
- Rebase on `main` before opening a pull request; do not merge `main` into a
  feature branch.

## Versioning

Vulcan starts at `0.1.0` and follows Semantic Versioning. The version is
mirrored in three places and must stay in sync:

- `package.json`
- `src-tauri/tauri.conf.json`
- `src-tauri/Cargo.toml`

Add a `CHANGELOG.md` entry for every user-visible change. Tag releases as
`vX.Y.Z` after the changelog entry lands.

## Design source of truth

The UI follows Vulcan's design system:

- `docs/port/*.md` — per-surface implementation specs for each workspace area.
- `docs/UI_REFERENCE.md` — design reference notes and visual principles.
- `src/index.css` — Vulcan Dark / Vulcan Light tokens; never hard-code colours
  in components.
- Use the `text-ui-*` scale for all interface typography. No raw `text-sm`,
  `text-xs`, or arbitrary pixel sizes.

Third-party attribution lives in `NOTICE.md`.
