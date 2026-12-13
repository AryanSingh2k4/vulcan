# Engine isolation

Vulcan runs its own private OpenCode engine. It never attaches to, reuses,
configures, restarts or reads state from the OpenCode app or background service
the user may already have installed. The two instances share nothing except the
engine binary itself when Vulcan is pointed at one.

## Private port

- Host: `127.0.0.1`
- Port: `4319`

OpenCode's default port is `4096`; Vulcan deliberately uses `4319` so a user
instance already listening on `4096` is never picked up, probed or stopped.
`engine_start` and `engine_status` only ever report `http://127.0.0.1:4319`.

The child is started as:

```
opencode serve --port 4319 --hostname 127.0.0.1 \
  --cors http://localhost:5173 \
  --cors http://tauri.localhost \
  --cors tauri://localhost
```

The three CORS origins cover the Vite dev server and the two origins Tauri uses
on Windows and macOS/Linux. No wildcard CORS origin is added.

## Private paths

Everything lives under `<app_data_dir>/engine`, where `app_data_dir` is Tauri's
per-app data directory (`%APPDATA%\ai.vulcan.desktop` on Windows,
`~/Library/Application Support/ai.vulcan.desktop` on macOS,
`~/.local/share/ai.vulcan.desktop` on Linux):

| Path | Purpose |
| --- | --- |
| `engine/config` | OpenCode config (`OPENCODE_CONFIG_DIR`, `XDG_CONFIG_HOME`) |
| `engine/data` | OpenCode data (`XDG_DATA_HOME`), including `opencode.db` |
| `engine/data/opencode.db` | session/database file (`OPENCODE_DB`) |
| `engine/state` | engine state (`XDG_STATE_HOME`) |
| `engine/cache` | engine cache (`XDG_CACHE_HOME`) |
| `engine/workspace` | default scratch project folder (`OPENCODE_DIRECTORY`) |
| `engine/workspace.json` | last folder the user opened with **Open workspace folder** |
| `engine/logs` | engine log (`opencode.log`) |

All directories are created before spawn. When the user has not picked a
folder, the child starts with `engine/workspace` as its current directory, so
relative writes stay inside the private tree rather than the user's project or
home directory. Choosing a project folder replaces that working directory and
`OPENCODE_DIRECTORY` for as long as that folder is selected; the app's config,
data, state, cache, database, password and logs always stay under
`engine/`.

## Environment isolation

The child inherits the normal process environment, but Vulcan first **removes**
every OpenCode/XDG variable that could redirect the engine at the user's setup:

```
OPENCODE_CONFIG, OPENCODE_CONFIG_CONTENT, OPENCODE_CONFIG_DIR,
OPENCODE_DB, OPENCODE_DIRECTORY, OPENCODE_PASSWORD,
OPENCODE_PORT, OPENCODE_HOSTNAME, OPENCODE_SERVER_PORT,
OPENCODE_SERVER_HOSTNAME, XDG_CONFIG_HOME, XDG_DATA_HOME,
XDG_STATE_HOME, XDG_CACHE_HOME
```

It then sets only the private values:

```
OPENCODE_CONFIG_DIR = <engine>/config
OPENCODE_DB         = <engine>/data/opencode.db
XDG_CONFIG_HOME     = <engine>/config
XDG_DATA_HOME       = <engine>/data
XDG_STATE_HOME      = <engine>/state
XDG_CACHE_HOME      = <engine>/cache
OPENCODE_DIRECTORY  = <selected project folder, or <engine>/workspace>
OPENCODE_PASSWORD   = <generated per start>
OPENCODE_DISABLE_AUTOUPDATE = 1
```

`OPENCODE_PASSWORD` is generated on each start from the current time in
nanoseconds and the Vulcan process id. It is returned in `EngineInfo.password`
so the frontend can authenticate against the private instance; it is never
written to the log. Auto-update is disabled so the private copy cannot rewrite
itself or a shared installation.

## Binary resolution

The engine binary is looked up, in order, at:

1. `VULCAN_OPENCODE_BIN` (if set and the file exists)
2. `<current_dir>/node_modules/@opencode/cli/bin/opencode.exe`
3. `<current_dir>/../node_modules/@opencode/cli/bin/opencode.exe`
4. `<exe dir>/opencode.exe` and `<exe dir>/resources/opencode.exe`
5. `node_modules/@opencode/cli/bin/opencode.exe` five levels above the exe
   (covers running `target/debug/app.exe` directly)
6. `<app resource dir>/opencode.exe`

There is intentionally no fallback to an `opencode` executable on `PATH`, so a
globally installed user copy is never launched by accident. If nothing is
found, `engine_start` fails with the list of paths it checked, plus a note when
`VULCAN_OPENCODE_BIN` was set to a missing file.

## Lifecycle

- **Start** (`engine_start`): resolves the project folder (explicit pick → last
  saved pick → private scratch workspace) and validates that it is a directory.
  If a Vulcan-owned child is already running in that same folder (`try_wait`
  returns `None`), its existing `EngineInfo` is returned; no second process is
  spawned. If it is running in a different folder, it is stopped and restarted
  there, because the engine pins its working directory at spawn. The child
  starts with piped stdio, stderr is appended to `engine/logs/opencode.log`, and
  stdout is captured there too. Vulcan waits up to 15 seconds for a line
  containing `server listening on`. A process that exits early, or a timeout,
  produces an error that includes the last stderr lines and the log path; the
  half-started process is killed.
- **Status** (`engine_status`): checks the child with `try_wait`. If it has
  exited, the stale child and info are cleared and `connected: false` is
  reported.
- **Stop** (`engine_stop`): kills and waits for the child, clearing state.
- **Drop**: `EngineState`'s `Drop` implementation kills and waits for any child
  still owned when the state is dropped, so closing Vulcan does not leave an
  orphaned engine behind.
- **Crash safety**: on Windows the child is assigned to a job object with
  `JOB_OBJECT_LIMIT_KILL_ON_JOB_CLOSE`. Force-killing `app.exe` closes the job
  handle and the OS reaps the engine, so port 4319 is released even after a
  crash or `taskkill /F`.

`EngineInfo` is camelCase over the bridge:

```ts
{
  connected: boolean;
  mode: string;              // "opencode"
  baseUrl: string | null;    // "http://127.0.0.1:4319" while running
  password: string | null;
  version: string | null;
  pid: number | null;
  workspace: string | null;  // absolute project folder the engine serves
}
```

## Guarantees

- Vulcan never proxies to or probes `127.0.0.1:4096` or any user-configured
  OpenCode URL.
- Vulcan never reads the user's OpenCode config, data directory, sessions,
  credentials or service registration.
- Vulcan never starts, stops or restarts the user's OpenCode service.
- Killing Vulcan's child only affects Vulcan's private engine.

## Known assumptions

- The engine is Windows-first; the resolved binary name is `opencode.exe`.
- For packaged builds, `tauri.conf.json` maps
  `node_modules/@opencode/cli/bin/opencode.exe` to the app resource directory as
  `opencode.exe`. In development, `VULCAN_OPENCODE_BIN` or the repo-local
  `node_modules/@opencode/cli/bin` path is used.
- A selected project folder is read and written by the engine under the
  permissions of the user who picked it. Vulcan still keeps all of its own
  state in `engine/`.
- The port is fixed at `4319`; if another process occupies it, the child's
  stderr (reported in the startup error) explains the bind failure.
- `OPENCODE_DISABLE_AUTOUPDATE` is a best-effort guard; if a future engine
  version does not recognise it, it is ignored.
- The startup mutex is held for the duration of the readiness wait, so a
  concurrent `engine_status` call waits for startup to finish rather than
  racing a second spawn.
