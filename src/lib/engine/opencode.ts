/**
 * Thin adapter around the OpenCode client for the Vulcan renderer.
 *
 * Responsibilities:
 * - Start/stop the bundled engine (Tauri) or read a configured remote engine
 *   (plain browser) and describe the connection.
 * - Create an `@opencode/client` instance with Basic auth.
 * - Provide small, typed helpers for the session/agent/model/VCS/PTY calls the
 *   UI needs, with consistent error messages.
 *
 * This module is renderer-safe: it never imports Node-only entrypoints such as
 * `@opencode/client/service`. The client is loaded lazily so the mock UI can
 * boot without an engine.
 */
import type {
  AgentListOutput,
  ModelListOutput,
  ModelRef,
  OpenCodeClient,
  PermissionReply,
  PtyCreateOutput,
  SessionInboxUser,
  SessionInterruptResponse,
  SessionMessagesResponse,
  VcsDiffInput,
} from "@opencode/client"
import { inTauri, invoke } from "../tauri"
import type { EngineStatus } from "../data/types"
import type {
  EngineConnection,
  EngineDiffFile,
  EngineEvent,
  EngineMessageList,
  EngineSession,
  EngineSessionList,
} from "./types"

export type {
  EngineAgent,
  EngineConnection,
  EngineDiffFile,
  EngineEvent,
  EngineMessage,
  EngineMessageList,
  EngineModel,
  EngineModelRef,
  EnginePermission,
  EnginePty,
  EngineSession,
  EngineSessionList,
} from "./types"

/** Vulcan's private engine port (deliberately not OpenCode's 4096). */
export const ENGINE_DEFAULT_PORT = 4319
export const ENGINE_DEFAULT_URL = `http://127.0.0.1:${ENGINE_DEFAULT_PORT}`

/** Shape returned by the Rust `engine_start` command (serde camelCase). */
interface EngineStartResult {
  connected?: boolean
  mode?: string
  baseUrl?: string
  /** Tolerated fallback while the Rust side settles on its serde naming. */
  base_url?: string
  password?: string
  version?: string
  pid?: number
  workspace?: string
}

function envValue(key: string): string | undefined {
  const env = import.meta.env as unknown as Record<string, string | undefined> | undefined
  const value = env?.[key]
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : undefined
}

function normalizeBaseUrl(url: string): string {
  return url.trim().replace(/\/+$/, "")
}

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

function isAbortError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "name" in error &&
    (error as { name?: unknown }).name === "AbortError"
  )
}

/** Runs an SDK call, rethrowing failures as a single readable `Error`. */
async function call<T>(label: string, fn: () => Promise<T>): Promise<T> {
  try {
    return await fn()
  } catch (cause) {
    if (isAbortError(cause)) throw cause
    throw new Error(`OpenCode ${label} failed: ${messageOf(cause)}`, { cause })
  }
}

/* -------------------------------------------------------------------------- */
/* Lifecycle                                                                  */
/* -------------------------------------------------------------------------- */

/**
 * Starts (or discovers) the local engine.
 *
 * - In Tauri: invokes the Rust `engine_start` command, optionally switching the
 *   engine to a project folder.
 * - In a browser: uses `VITE_OPENCODE_URL` / `VITE_OPENCODE_PASSWORD`.
 *
 * Returns `null` when no engine is available; this is not an error.
 */
export async function startLocalEngine(directory?: string): Promise<EngineConnection | null> {
  if (inTauri()) {
    let result: EngineStartResult
    try {
      result = await invoke<EngineStartResult>(
        "engine_start",
        directory ? { directory } : undefined,
      )
    } catch (cause) {
      throw new Error(
        `Could not start the Vulcan engine: ${messageOf(cause)}`,
        { cause },
      )
    }

    const baseUrl = result.baseUrl ?? result.base_url
    if (!result.connected || !baseUrl) {
      throw new Error(
        "The Vulcan engine started but did not report a connection. Check the engine log for details.",
      )
    }

    return {
      baseUrl: normalizeBaseUrl(baseUrl),
      password: result.password,
      version: result.version,
      pid: result.pid,
      workspace: result.workspace,
    }
  }

  const configured = envValue("VITE_OPENCODE_URL")
  if (!configured) return null

  return {
    baseUrl: normalizeBaseUrl(configured),
    password: envValue("VITE_OPENCODE_PASSWORD"),
  }
}

/** Stops the engine started by the desktop bridge. No-op in a browser. */
export async function stopLocalEngine(): Promise<void> {
  if (!inTauri()) return
  try {
    await invoke<void>("engine_stop")
  } catch (cause) {
    throw new Error(`Failed to stop the local engine: ${messageOf(cause)}`, { cause })
  }
}

/**
 * Best-effort engine probe used during UI boot.
 *
 * Kept for backwards compatibility with the existing app shell; new code
 * should prefer `startLocalEngine()` and `createClient()`.
 */
export async function detectEngine(): Promise<EngineStatus> {
  if (inTauri()) {
    try {
      return await invoke<EngineStatus>("engine_status")
    } catch {
      // The desktop bridge is unavailable; keep the UI usable in mock mode.
      return { connected: false, mode: "mock" }
    }
  }

  const configuredUrl = envValue("VITE_OPENCODE_URL")?.replace(/\/$/, "")
  if (configuredUrl) {
    try {
      const response = await fetch(`${configuredUrl}/api/info`, {
        signal: AbortSignal.timeout(1400),
      })
      if (response.ok) {
        const info = (await response.json()) as { version?: string }
        return {
          connected: true,
          mode: "opencode",
          version: info.version,
          baseUrl: configuredUrl,
        }
      }
    } catch {
      // Fall through to mock mode.
    }
  }

  return { connected: false, mode: "mock" }
}

/* -------------------------------------------------------------------------- */
/* Client                                                                     */
/* -------------------------------------------------------------------------- */

function basicAuthHeader(password: string): string {
  try {
    // The engine password is ASCII; btoa rejects anything else with a clear error.
    return `Basic ${btoa(`opencode:${password}`)}`
  } catch (cause) {
    throw new Error(
      "OpenCode passwords must contain only ASCII characters (Basic auth is base64-encoded).",
      { cause },
    )
  }
}

/** Fast reachability probe used before creating the SDK client. */
export async function probeConnection(connection: EngineConnection): Promise<boolean> {
  try {
    const response = await fetch(`${connection.baseUrl}/api/info`, {
      headers: connection.password
        ? { Authorization: basicAuthHeader(connection.password) }
        : undefined,
      signal: AbortSignal.timeout(1500),
    })
    return response.ok
  } catch {
    return false
  }
}

/**
 * Creates an SDK client for a connection.
 *
 * The SDK is imported dynamically so this module stays cheap to load and never
 * pulls in Node-only code paths.
 */
export async function createClient(connection: EngineConnection): Promise<OpenCodeClient> {
  const headers = connection.password
    ? { Authorization: basicAuthHeader(connection.password) }
    : undefined

  let sdk: typeof import("@opencode/client")
  try {
    sdk = await import("@opencode/client")
  } catch (cause) {
    throw new Error(`Failed to load @opencode/client: ${messageOf(cause)}`, { cause })
  }

  try {
    return sdk.OpenCode.make({ baseUrl: connection.baseUrl, headers })
  } catch (cause) {
    throw new Error(
      `Failed to create an OpenCode client for ${connection.baseUrl}: ${messageOf(cause)}`,
      { cause },
    )
  }
}

/**
 * Streams engine events until the stream ends or `signal` aborts.
 *
 * `onEvent` exceptions are propagated; aborting is treated as a clean stop.
 */
export async function subscribe(
  client: OpenCodeClient,
  onEvent: (event: EngineEvent) => void,
  signal?: AbortSignal,
): Promise<void> {
  if (signal?.aborted) return

  try {
    const events = client.event.subscribe(signal ? { signal } : undefined)
    for await (const event of events) {
      if (signal?.aborted) break
      onEvent(event as unknown as EngineEvent)
    }
  } catch (cause) {
    if (signal?.aborted || isAbortError(cause)) return
    throw new Error(`OpenCode event subscription failed: ${messageOf(cause)}`, { cause })
  }
}

/* -------------------------------------------------------------------------- */
/* Sessions                                                                   */
/* -------------------------------------------------------------------------- */

/** Newest-first list of sessions, 50 per page. */
export function listSessions(
  client: OpenCodeClient,
  directory?: string,
): Promise<EngineSessionList> {
  return call("session list", () =>
    client.session.list({ directory, limit: 50, order: "desc" }),
  )
}

/** Creates a session inside `directory`, optionally with a title and agent. */
export function createSession(
  client: OpenCodeClient,
  directory: string,
  title?: string,
  agent?: string,
): Promise<EngineSession> {
  return call("session create", () =>
    client.session.create({ location: { directory }, title, agent }),
  )
}

/** Loads the most recent 200 messages for a session. */
export function getMessages(
  client: OpenCodeClient,
  sessionID: string,
): Promise<EngineMessageList> {
  // The public SDK exposes this as `client.message.list`. Some 2.x builds also
  // nest it under `client.session.message.list`; prefer that when present.
  const legacy = (
    client.session as unknown as {
      message?: {
        list?: (input: {
          sessionID: string
          limit?: number
        }) => Promise<SessionMessagesResponse>
      }
    }
  ).message?.list

  if (legacy) {
    return call("message list", () => legacy.call(client.session, { sessionID, limit: 200 }))
  }

  return call("message list", () => client.message.list({ sessionID, limit: 200 }))
}

/** Sends a user prompt to a session. */
export function prompt(
  client: OpenCodeClient,
  sessionID: string,
  text: string,
): Promise<SessionInboxUser> {
  return call("session prompt", () => client.session.prompt({ sessionID, text }))
}

/** Interrupts the current generation for a session. */
export function interrupt(
  client: OpenCodeClient,
  sessionID: string,
): Promise<SessionInterruptResponse> {
  return call("session interrupt", () => client.session.interrupt({ sessionID }))
}

/** Switches the session's active model. */
export function switchModel(
  client: OpenCodeClient,
  sessionID: string,
  model: ModelRef,
): Promise<void> {
  return call("session switch model", () => client.session.switchModel({ sessionID, model }))
}

/** Switches the session's active agent. */
export function switchAgent(
  client: OpenCodeClient,
  sessionID: string,
  agent: string,
): Promise<void> {
  return call("session switch agent", () => client.session.switchAgent({ sessionID, agent }))
}

/** Answers a permission request (`once`, `always`, or `reject`). */
export function replyPermission(
  client: OpenCodeClient,
  sessionID: string,
  requestID: string,
  decision: PermissionReply,
  message?: string,
): Promise<void> {
  return call("permission reply", () =>
    client.permission.reply({ sessionID, requestID, decision, message }),
  )
}

/* -------------------------------------------------------------------------- */
/* Introspection                                                              */
/* -------------------------------------------------------------------------- */

/** Lists agents available for `directory` (`{ location, data }`). */
export function listAgents(
  client: OpenCodeClient,
  directory?: string,
): Promise<AgentListOutput> {
  return call("agent list", () => client.agent.list({ location: { directory } }))
}

/** Lists models available for `directory` (`{ location, data }`). */
export function listModels(
  client: OpenCodeClient,
  directory?: string,
): Promise<ModelListOutput> {
  return call("model list", () => client.model.list({ location: { directory } }))
}

/**
 * Files changed by a session.
 *
 * The SDK returns a bare array here; we normalize it to `{ data }` so the
 * result matches the other list helpers (and is easy to unwrap defensively).
 */
export async function sessionDiff(
  client: OpenCodeClient,
  sessionID: string,
): Promise<{ data: EngineDiffFile[] }> {
  const data = await call("session diff", () => client.session.diff({ sessionID }))
  return { data }
}

/** Repository diff for `directory`, including untracked files by default. */
export function vcsDiff(
  client: OpenCodeClient,
  directory: string,
  mode: VcsDiffInput["mode"] = "working",
): Promise<{ data: EngineDiffFile[] }> {
  return call("vcs diff", async () => {
    const result = await client.vcs.diff({
      location: { directory },
      mode,
      untracked: "files",
    })
    return { data: Array.isArray(result) ? result : result.data }
  })
}

/** Starts a pseudo-terminal in `cwd`. */
export function createPty(
  client: OpenCodeClient,
  directory: string,
  command: string,
  args: readonly string[],
  cwd: string,
): Promise<PtyCreateOutput> {
  return call("pty create", () =>
    client.pty.create({ location: { directory }, command, args, cwd, title: command }),
  )
}
