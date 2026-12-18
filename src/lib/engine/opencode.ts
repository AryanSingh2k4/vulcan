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

/* -------------------------------------------------------------------------- */
/* Session lifecycle                                                          */
/* -------------------------------------------------------------------------- */

/** Deletes a session and its messages from the engine. */
export function deleteSession(client: OpenCodeClient, sessionID: string): Promise<void> {
  return call("session delete", () => client.session.remove({ sessionID }))
}

/** Forks a session at an optional message boundary. */
export function forkSession(
  client: OpenCodeClient,
  sessionID: string,
  before?: string,
): Promise<EngineSession> {
  return call("session fork", () =>
    client.session.fork(before ? { sessionID, before } : { sessionID }),
  )
}

/** Renames or archives a session. */
export function updateSession(
  client: OpenCodeClient,
  sessionID: string,
  patch: { title?: string; archived?: boolean },
): Promise<void> {
  return call("session update", () => client.session.update({ sessionID, ...patch }))
}

/** Runs an engine slash command (for example `review` or `compact`). */
export function runCommand(
  client: OpenCodeClient,
  sessionID: string,
  name: string,
  text: string,
): Promise<void> {
  return call("session command", () =>
    client.session.command({ sessionID, name, text }),
  )
}

/** Requests engine-side context compaction for a session. */
export function compactSession(client: OpenCodeClient, sessionID: string): Promise<void> {
  return call("session compact", async () => {
    await client.session.compact({ sessionID })
  })
}

/** Reverts the files changed by a message back to an earlier state. */
export function revertStage(
  client: OpenCodeClient,
  sessionID: string,
  messageID: string,
  files = true,
): Promise<void> {
  return call("session revert stage", async () => {
    await client.session.revert.stage({ sessionID, messageID, files })
  })
}

/** Clears a staged revert without applying it. */
export function revertClear(client: OpenCodeClient, sessionID: string): Promise<void> {
  return call("session revert clear", () => client.session.revert.clear({ sessionID }))
}

/** Applies a staged revert. */
export function revertCommit(client: OpenCodeClient, sessionID: string): Promise<void> {
  return call("session revert commit", () => client.session.revert.commit({ sessionID }))
}

/* -------------------------------------------------------------------------- */
/* Questions / forms                                                          */
/* -------------------------------------------------------------------------- */

/** Writes a text file inside the engine's workspace root. */
export async function writeWorkspaceFile(
  client: OpenCodeClient,
  directory: string,
  path: string,
  content: string,
): Promise<void> {
  const bytes = new TextEncoder().encode(content)
  await call("file write", () =>
    (client.experimental.file as any).write({
      location: { directory },
      path,
      payload: bytes,
    }),
  )
}

/** Lists pending engine forms (questions) for a session. */
export function listForms(client: OpenCodeClient, sessionID: string): Promise<any[]> {
  return call("session forms", () => client.session.form.list({ sessionID })) as Promise<any[]>
}

/** Answers an engine form. */
export function replyForm(
  client: OpenCodeClient,
  sessionID: string,
  formID: string,
  answer: Record<string, string | number | boolean | string[]>,
): Promise<void> {
  return call("session form reply", () =>
    client.session.form.reply({ sessionID, formID, answer }),
  )
}

/** Cancels an engine form. */
export function cancelForm(
  client: OpenCodeClient,
  sessionID: string,
  formID: string,
  message?: string,
): Promise<void> {
  return call("session form cancel", () =>
    client.session.form.cancel(message ? { sessionID, formID, message } : { sessionID, formID }),
  )
}

/* -------------------------------------------------------------------------- */
/* Engine resources (settings)                                                */
/* -------------------------------------------------------------------------- */

/** Slash commands reported by the engine. */
export function listCommands(client: OpenCodeClient, directory?: string): Promise<any[]> {
  return call("command list", async () => {
    const result = await client.command.list({ location: { directory } })
    return (result as { data?: unknown[] })?.data ?? []
  })
}

/** Skills reported by the engine. */
export function listSkills(client: OpenCodeClient, directory?: string): Promise<any[]> {
  return call("skill list", async () => {
    const result = await client.skill.list({ location: { directory } })
    return (result as { data?: unknown[] })?.data ?? []
  })
}

/** MCP servers configured for the workspace. */
export function listMcp(client: OpenCodeClient, directory?: string): Promise<any[]> {
  return call("mcp list", async () => {
    const result = await client.mcp.list({ location: { directory } })
    return (result as { data?: unknown[] })?.data ?? []
  })
}

/** Adds an MCP server to the workspace configuration. */
export function addMcp(
  client: OpenCodeClient,
  directory: string,
  server: string,
  config: Record<string, unknown>,
): Promise<void> {
  return call("mcp add", () =>
    (client.experimental.mcp as any).add({
      server,
      location: { directory },
      config,
    }),
  )
}

/** Removes an MCP server from the workspace configuration. */
export function removeMcp(
  client: OpenCodeClient,
  directory: string,
  server: string,
): Promise<void> {
  return call("mcp remove", () =>
    (client.experimental.mcp as any).remove({ server, location: { directory } }),
  )
}

/** Connects a configured MCP server. */
export function connectMcp(
  client: OpenCodeClient,
  directory: string,
  server: string,
): Promise<void> {
  return call("mcp connect", () =>
    (client.experimental.mcp as any).connect({ server, location: { directory } }),
  )
}

/** Disconnects a configured MCP server. */
export function disconnectMcp(
  client: OpenCodeClient,
  directory: string,
  server: string,
): Promise<void> {
  return call("mcp disconnect", () =>
    (client.experimental.mcp as any).disconnect({ server, location: { directory } }),
  )
}

/** Plugins loaded by the engine. */
export function listPlugins(client: OpenCodeClient, directory?: string): Promise<any[]> {
  return call("plugin list", async () => {
    const result = await client.plugin.list({ location: { directory } })
    return (result as { data?: unknown[] })?.data ?? []
  })
}

/** Checks for plugin updates. */
export function checkPlugins(client: OpenCodeClient, directory?: string): Promise<unknown> {
  return call("plugin check", () =>
    (client.plugin as any).check({ location: { directory } }),
  )
}

/** Updates a plugin by id. */
export function updatePlugin(
  client: OpenCodeClient,
  directory: string,
  id: string,
): Promise<void> {
  return call("plugin update", () =>
    (client.plugin as any).update({ location: { directory }, id }),
  )
}

/** Git worktrees managed by the engine for a project. */
export function listWorktrees(client: OpenCodeClient, projectID: string): Promise<any[]> {
  return call("worktree list", async () => {
    const result = await client.worktree.list({ projectID })
    return Array.isArray(result) ? result : []
  })
}

/** Creates a managed worktree for a project. */
export function createWorktree(
  client: OpenCodeClient,
  projectID: string,
  options: { name?: string; branch?: string; from?: string; directory?: string },
): Promise<{ directory: string }> {
  return call("worktree create", () =>
    client.worktree.create({ projectID, ...options }),
  ) as Promise<{ directory: string }>
}

/** Removes a managed worktree. */
export function removeWorktree(
  client: OpenCodeClient,
  projectID: string,
  directory: string,
  force = false,
): Promise<void> {
  return call("worktree remove", () =>
    client.worktree.remove({ projectID, directory, force }),
  )
}

/** Working-tree status (branch + changed files). */
export function vcsStatus(
  client: OpenCodeClient,
  directory: string,
): Promise<{ branch?: string; files: Array<{ file: string; additions: number; deletions: number; status: string }> }> {
  return call("vcs status", async () => {
    const result = await client.vcs.status({ location: { directory } })
    return (result as any)?.data ?? { files: [] }
  })
}

/** Projects known to the engine. */
export function listProjects(client: OpenCodeClient, _directory?: string): Promise<any[]> {
  return call("project list", async () => {
    const result = await client.project.list()
    return Array.isArray(result) ? result : []
  })
}

/** Engine usage statistics for a project and optional time range. */
export function sessionStats(
  client: OpenCodeClient,
  input?: { from?: number; to?: number; project?: string },
): Promise<any> {
  return call("session stats", () => {
    const api = client.experimental.session as any
    return api.stats(input ?? {})
  })
}

/** Resolved engine configuration for a workspace. */
export function getConfig(client: OpenCodeClient, directory?: string): Promise<any[]> {
  return call("config get", async () => {
    const result = await client.config.get({ location: { directory } })
    return Array.isArray(result) ? result : []
  })
}

/** Updates supported engine configuration values (for example the shell). */
export function updateConfig(
  client: OpenCodeClient,
  input: { shell?: string | null; experimental?: { mcp_apps?: boolean | null; env_secrets?: boolean | null } },
): Promise<void> {
  return call("config update", () => (client.config as any).update(input))
}

/** Lists shell options the engine can use. */
export function listShells(client: OpenCodeClient): Promise<any[]> {
  return call("config shells", async () => {
    const result = await client.config.shells()
    return Array.isArray(result) ? result : []
  })
}

/** Lists background automations for the workspace. */
export function listAutomations(client: OpenCodeClient, directory?: string): Promise<any[]> {
  return call("automation list", async () => {
    const result = await (client.experimental.automation as any).list({
      location: { directory },
    })
    return Array.isArray(result) ? result : []
  })
}

/** Creates a background automation. */
export function createAutomation(
  client: OpenCodeClient,
  directory: string,
  input: Record<string, unknown>,
): Promise<any> {
  return call("automation create", () =>
    (client.experimental.automation as any).create({ location: { directory }, ...input }),
  )
}

/** Pauses an automation. */
export function pauseAutomation(client: OpenCodeClient, automationID: string): Promise<void> {
  return call("automation pause", () =>
    (client.experimental.automation as any).pause({ automationID }),
  )
}

/** Resumes a paused automation. */
export function resumeAutomation(client: OpenCodeClient, automationID: string): Promise<void> {
  return call("automation resume", () =>
    (client.experimental.automation as any).resume({ automationID }),
  )
}

/** Runs an automation immediately. */
export function runAutomation(client: OpenCodeClient, automationID: string): Promise<void> {
  return call("automation run", () =>
    (client.experimental.automation as any).run({ automationID }),
  )
}

/** Deletes an automation. */
export function deleteAutomation(client: OpenCodeClient, automationID: string): Promise<void> {
  return call("automation delete", () =>
    (client.experimental.automation as any).delete({ automationID }),
  )
}
