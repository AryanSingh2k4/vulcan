# Changelog

All notable changes to Vulcan are documented here.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added

- Ported the ZCode Zai Dark / Zai Light token layer, UI type scale, and Windows
  panel geometry (6px panels, 4px inset, 264px rail).
- Vulcan symbol mark from `public/brand`, used as the application icon.

### Changed

- UI typography now uses the platform system stack, matching ZCode.
- Removed the previous wordmark treatment; only the symbol mark is used.

## [0.1.0] - 2026-12-12

### Added

- Tauri 2 + React + TypeScript + Vite desktop shell.
- Isolated OpenCode engine supervisor on a private port with private config,
  data, state, cache, and database.
- Live OpenCode adapter: sessions, messages, streaming prompts, interrupts,
  permissions, models, agents, diffs, and PTY metadata.
- ZCode-style workspace shell, sidebar, composer, and side-pane launcher.
- SQLite persistence helpers and a unified-diff parser.
