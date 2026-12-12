# Third-party notices

Vulcan is an independent desktop application. It uses the following open-source
projects and ports design and interaction patterns from them.

## OpenCode

- Project: https://github.com/sst/opencode
- License: MIT
- Usage: Vulcan runs OpenCode as an isolated local engine (JSON-RPC/HTTP
  service, session store, model catalog, PTY and file APIs). Vulcan does not
  modify OpenCode and does not share the user's OpenCode installation, config,
  sessions, or database.

## ZCode

- Project: https://github.com/zai-org/ZCode
- License: Apache License 2.0
- Usage: Vulcan ports ZCode's workspace shell, design tokens, typography scale,
  sidebar, composer, side-pane launcher, settings surfaces, and the terminal,
  file-tree, and browser interaction patterns. Ported files are re-implemented
  in Vulcan's React/TypeScript stack; the original licence and attribution are
  preserved here.

Apache 2.0 licence text: https://www.apache.org/licenses/LICENSE-2.0

## Fonts

Vulcan uses the platform UI font stack and does not bundle a display typeface.
The Vulcan symbol mark is an original asset supplied by the project owner and
is not part of ZCode.
