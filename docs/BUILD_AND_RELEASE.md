# Build and release

This document covers the local development loop, the checks that must be green
before a merge, how installers are produced, and how releases are versioned.
For the engine's process and filesystem isolation, see
`docs/ENGINE_ISOLATION.md`.

## Prerequisites

- **Node.js 20+** with npm (Vite 8 requires 20.19+ or 22.12+).
- **Rust 1.92+** installed with `rustup`. The crate uses edition 2024 and pins
  `rust-version = "1.92"` in `src-tauri/Cargo.toml`.
- **WebView2 runtime** (Evergreen). It ships with current Windows 10/11; if the
  app opens a blank window, install the Evergreen runtime.
- **Windows build tools**: Visual Studio Build Tools with the
  "Desktop development with C++" workload (MSVC compiler and Windows SDK). The
  Rust MSVC toolchain needs them to link.
- The OpenCode CLI is a dev dependency (`@opencode/cli`); `npm install` puts the
  engine binary at `node_modules/@opencode/cli/bin/opencode.exe`.

## Development

There are two loops:

```bash
npm run desktop   # real app: Tauri window + private engine
npm run dev       # browser UI only: Vite on http://localhost:5173
```

- `npm run desktop` runs `tauri dev`. Tauri starts Vite through
  `beforeDevCommand`, compiles the Rust shell, opens the native window, and the
  Rust supervisor (`src-tauri/src/engine.rs`) launches Vulcan's private engine
  on `127.0.0.1:4319`. This is the only mode that exercises the PTY terminal,
  native filesystem access, and engine lifecycle end to end.
- `npm run dev` runs only the Vite dev server. There is no Rust process and no
  engine supervisor. The UI loads in a normal browser and talks to whatever
  `VITE_OPENCODE_URL` / `VITE_OPENCODE_PASSWORD` point at; without those it has
  no engine, so engine-backed surfaces stay offline. Use it for fast layout and
  component work.

The multi-page website lives in `website/` with its own package and build:

```bash
cd website
npm install
npm run dev      # Vite on http://localhost:5180
npm run build    # static output in website/dist (Vercel / Cloudflare Pages)
```

## Checks

Run these before committing:

```bash
npm run typecheck
npm test
npm run lint
npm run build
cargo check --manifest-path src-tauri/Cargo.toml
```

| Command | What it does |
| --- | --- |
| `npm run typecheck` | `tsc -b` over the app and node projects; no emit. |
| `npm test` | Vitest in a Node environment, matching `src/**/*.test.ts`. |
| `npm run test:watch` | Same tests in watch mode while editing. |
| `npm run lint` | oxlint over the repo. |
| `npm run build` | Typecheck, then the production Vite bundle in `dist/`. |
| `cargo check --manifest-path src-tauri/Cargo.toml` | Fast Rust type/borrow check without linking the app. |

Tests are plain unit tests over pure logic (diff parsing, chat/composer
helpers, review helpers, needs-you form validation, plan extraction, settings
helpers, formatting). They do not mount React components or launch the engine,
so they need no browser, WebView, or Rust toolchain.

## Installer

```bash
npm run desktop:build
```

This runs `tauri build`: it executes `npm run build` for the frontend, compiles
the Rust shell in release mode, and bundles the result. On Windows
(`"targets": "all"` in `src-tauri/tauri.conf.json`) the artifacts land under:

```
src-tauri/target/release/bundle/
  msi/Vulcan_<version>_x64_en-US.msi
  nsis/Vulcan_<version>_x64-setup.exe
```

Ship one of those installers. The engine binary is copied into the app
resources from `node_modules/@opencode/cli/bin/opencode.exe` and renamed to
`opencode.exe`, as declared in the `bundle.resources` map in
`src-tauri/tauri.conf.json`. Rebuild after changing the `@opencode/cli`
version so the bundled engine matches.

`tauri build --no-bundle` (for example
`npm run desktop:build -- --no-bundle`) compiles the release app but stops
before packaging. It leaves the raw executable at
`src-tauri/target/release/app.exe` and produces **no** MSI/NSIS installer. That
is useful for a quick compile check or for running the executable directly from
the target tree, but it is not a distributable build: the installer is what
lays out the app resources (including `opencode.exe`) for end users.

## Versioning and releases

Vulcan follows [Semantic Versioning](https://semver.org/): `MAJOR.MINOR.PATCH`.
While the project is pre-1.0, features bump the minor and fixes bump the patch.

Commits follow [Conventional Commits](https://www.conventionalcommits.org/)
(`feat:`, `fix:`, `docs:`, `test:`, `chore:`, …); see `docs/CONTRIBUTING.md`
for the allowed types and scopes. The commit log is the input to the changelog.

To cut a release:

1. Keep the version in sync in all three places:
   - `package.json`
   - `src-tauri/tauri.conf.json`
   - `src-tauri/Cargo.toml`
2. Add the matching `## [X.Y.Z]` section to `CHANGELOG.md`.
3. Run the full check list above.
4. Commit and tag `vX.Y.Z` (for example `v0.2.1`), then push the tag. Tags are
   the release boundary; never re-tag a published version.

## Private engine data

At runtime the engine writes only inside Tauri's per-app data directory. On
Windows that is:

```
%APPDATA%\ai.vulcan.desktop\engine\
  config\      OpenCode config   (OPENCODE_CONFIG_DIR, XDG_CONFIG_HOME)
  data\        data + opencode.db (XDG_DATA_HOME, OPENCODE_DB)
  state\       engine state      (XDG_STATE_HOME)
  cache\       engine cache      (XDG_CACHE_HOME)
  workspace\   default scratch project (OPENCODE_DIRECTORY)
  workspace.json  last folder chosen with Open workspace folder
  logs\        opencode.log
```

The engine is isolated from any OpenCode install the user already has: Vulcan
uses its own port, removes inherited `OPENCODE_*` / `XDG_*` variables before
spawn, and never falls back to an `opencode` executable on `PATH`. See
`docs/ENGINE_ISOLATION.md` for the full environment and lifecycle contract.

Deleting `%APPDATA%\ai.vulcan.desktop\engine\` while Vulcan is closed resets the
private engine (sessions, config, cache, logs); it does not touch the user's own
OpenCode data. Uninstalling Vulcan does not remove this directory.

In development the binary is resolved from the repo-local
`node_modules/@opencode/cli/bin/opencode.exe` (or `VULCAN_OPENCODE_BIN`). In a
packaged build it is read from the app resources as `opencode.exe`.
