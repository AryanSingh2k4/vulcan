/**
 * Local, renderer-friendly aliases for the OpenCode client payloads.
 *
 * The SDK (`@opencode/client`) ships accurate generated types, so most engine
 * types are re-exported aliases rather than hand-written duplicates. Only the
 * shapes that the UI relies on directly are narrowed here.
 *
 * Everything in this module is type-only: importing it has no runtime cost.
 */
import type {
  AgentInfo,
  FileDiffInfo,
  ModelInfo,
  ModelRef,
  PermissionRequest,
  Pty,
  SessionInfo,
  SessionMessageInfo,
  SessionMessagesResponse,
  SessionsResponse,
} from "@opencode/client"

/** Connection details for a locally started (or configured) OpenCode server. */
export interface EngineConnection {
  /** Server origin, without a trailing slash, e.g. `http://127.0.0.1:4319`. */
  baseUrl: string
  /** Basic-auth password; the SDK username is always `opencode`. */
  password?: string
  /** Server version reported by the desktop bridge, when known. */
  version?: string
  /** Process id reported by the desktop bridge, when known. */
  pid?: number
  /** Project folder the engine serves; absent for the private scratch space. */
  workspace?: string
}

/**
 * Broad event shape emitted by `client.event.subscribe()`.
 *
 * The SDK models events as a very large discriminated union. The adapter
 * intentionally erases that into `{ type, data }` so UI code can switch on
 * event names without importing the entire union.
 */
export interface EngineEvent {
  type: string
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- mirrors the SDK's open-ended payloads
  data?: any
}

/** A session as returned by `session.list`, `session.create`, etc. */
export type EngineSession = SessionInfo

/** A single message (user/assistant/tool/system/...) from a session. */
export type EngineMessage = SessionMessageInfo

/** A permission request awaiting a decision from the user. */
export type EnginePermission = PermissionRequest

/** An available agent. */
export type EngineAgent = AgentInfo

/** An available model. */
export type EngineModel = ModelInfo

/** A provider/model reference used when switching models. */
export type EngineModelRef = ModelRef

/** A file-level diff produced by `session.diff` or `vcs.diff`. */
export type EngineDiffFile = FileDiffInfo

/** A pseudo-terminal created via `pty.create`. */
export type EnginePty = Pty

/** Paginated session list response: `{ data, cursor }`. */
export type EngineSessionList = SessionsResponse

/** Paginated message list response: `{ data, cursor }`. */
export type EngineMessageList = SessionMessagesResponse
