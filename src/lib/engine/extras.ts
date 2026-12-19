/**
 * Typed wrappers for the OpenCode engine APIs wired beyond the original
 * session/agent/model surface: providers & credentials, integrations, saved
 * permissions, environment secrets, web search, jobs/shells, context usage,
 * inbox queueing, session instructions, session export/import/move, VCS
 * branches and engine info.
 *
 * All helpers accept the live `@opencode/client` instance and consistently
 * rethrow failures as readable `Error`s.
 */
import type { OpenCodeClient } from "@opencode/client"

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

async function call<T>(label: string, fn: () => Promise<T>): Promise<T> {
  try {
    return await fn()
  } catch (cause) {
    throw new Error(`OpenCode ${label} failed: ${messageOf(cause)}`, { cause })
  }
}

const loc = (directory?: string) => ({ location: { directory } })
const dataOf = <T>(result: any): T => (result && "data" in result ? result.data : result) as T

/* -------------------------------------------------------------------------- */
/* Engine info / usage / flags                                                */
/* -------------------------------------------------------------------------- */

export interface EngineServerInfo {
  version: string
  pid: number
  hostname?: string
  urls: string[]
  paths?: { tmp?: string }
  capabilities?: { persistentPty?: boolean }
}

export interface EngineFeatureFlags {
  full_codemode?: boolean
  mcp_apps?: boolean
  env_secrets?: boolean
  [key: string]: boolean | undefined
}

export interface EngineUsageLimits {
  workspace?: { id: string; name?: string; usageURL: string }
  go?: {
    rolling?: EngineUsageMeter
    weekly?: EngineUsageMeter
    monthly?: EngineUsageMeter
  }
  budgets?: EngineUsageBudget[]
}

export interface EngineUsageMeter {
  percent: number
  limited: boolean
  resetsAt: number
}

export interface EngineUsageBudget {
  id: string
  limit: number
  spent: number
  scope: "each" | "combined"
  per: "set" | "model"
  coverage: "all" | "models"
  models?: Array<{ model?: string; provider?: string; limit?: number; spent?: number }>
  vendors?: string[]
  picked?: boolean
  shared?: boolean
  resetsAt: number
}

export function getServerInfo(client: OpenCodeClient): Promise<EngineServerInfo> {
  return call("server info", () => client.server.info() as Promise<EngineServerInfo>)
}

export function getLocation(
  client: OpenCodeClient,
): Promise<{ directory: string; project?: { id: string; directory: string; canonical: string } }> {
  return call("location get", () => client.location.get() as Promise<any>)
}

export function getFeatureFlags(
  client: OpenCodeClient,
  directory?: string,
): Promise<EngineFeatureFlags> {
  return call("feature flags", async () => {
    const result = await (client.experimental as any).flag.get(loc(directory))
    return dataOf<EngineFeatureFlags>(result) ?? {}
  })
}

export function getMigrationStatus(client: OpenCodeClient): Promise<any> {
  return call("migration status", () =>
    (client.experimental as any).migration.v1.status(),
  )
}

export function getUsageLimits(
  client: OpenCodeClient,
  directory?: string,
): Promise<EngineUsageLimits | null> {
  return call("usage limits", async () => {
    const result = await (client.experimental as any).usage.limits(loc(directory))
    return (dataOf<EngineUsageLimits | null>(result) ?? null) as EngineUsageLimits | null
  })
}

export function getDefaultModel(client: OpenCodeClient, directory?: string): Promise<any> {
  return call("default model", async () => {
    const result = await client.model.default(loc(directory))
    return dataOf<any>(result) ?? null
  })
}

/* -------------------------------------------------------------------------- */
/* Providers, credentials, integrations                                       */
/* -------------------------------------------------------------------------- */

export interface EngineProviderInfo {
  id: string
  canonical?: string
  integrationID?: string
  name: string
  activation: "auto" | "enabled" | "disabled" | string
  package?: string
  compatibility?: Record<string, unknown>
}

export interface EngineCredentialInfo {
  id: string
  integrationID: string
  label: string
  active: boolean
  value?: { type?: string; key?: string; metadata?: Record<string, unknown> }
}

export interface EngineIntegrationMethod {
  id?: string
  type: "oauth" | "command" | "key" | "external" | "env" | string
  label?: string
  command?: string[]
  names?: string[]
  form?: unknown[]
}

export interface EngineConnectionInfo {
  type: "credential" | "env" | string
  id?: string
  label?: string
  name?: string
  method?: string
  status?: string
}

export interface EngineIntegrationInfo {
  id: string
  name: string
  metadata?: Record<string, unknown>
  methods: EngineIntegrationMethod[]
  connections: EngineConnectionInfo[]
}

export function listProviders(
  client: OpenCodeClient,
  directory?: string,
): Promise<EngineProviderInfo[]> {
  return call("provider list", async () => {
    const result = await client.provider.list(loc(directory))
    return (dataOf<EngineProviderInfo[]>(result) ?? []) as EngineProviderInfo[]
  })
}

export function getProvider(
  client: OpenCodeClient,
  providerID: string,
  directory?: string,
): Promise<EngineProviderInfo> {
  return call("provider get", async () => {
    const result = await client.provider.get({ providerID, ...loc(directory) })
    return dataOf<EngineProviderInfo>(result)
  })
}

export function listCredentials(client: OpenCodeClient): Promise<EngineCredentialInfo[]> {
  return call("credential list", async () => {
    const result = await client.credential.list()
    return Array.isArray(result) ? (result as EngineCredentialInfo[]) : []
  })
}

export function createCredential(
  client: OpenCodeClient,
  input: {
    integrationID: string
    label?: string
    activate?: boolean
    value: Record<string, unknown>
  },
): Promise<EngineCredentialInfo> {
  return call("credential create", () => client.credential.create(input as any))
}

export function updateCredential(
  client: OpenCodeClient,
  credentialID: string,
  label: string,
): Promise<void> {
  return call("credential update", () => client.credential.update({ credentialID, label }))
}

export function activateCredential(
  client: OpenCodeClient,
  credentialID: string,
): Promise<void> {
  return call("credential activate", () => client.credential.activate({ credentialID }))
}

export function removeCredential(
  client: OpenCodeClient,
  credentialID: string,
): Promise<void> {
  return call("credential remove", () => client.credential.remove({ credentialID }))
}

export function listIntegrations(
  client: OpenCodeClient,
  directory?: string,
): Promise<EngineIntegrationInfo[]> {
  return call("integration list", async () => {
    const result = await client.integration.list(loc(directory))
    return (dataOf<EngineIntegrationInfo[]>(result) ?? []) as EngineIntegrationInfo[]
  })
}

export function connectIntegrationKey(
  client: OpenCodeClient,
  input: {
    integrationID: string
    key: string
    label?: string
    answer?: Record<string, string | number | boolean | string[]>
    directory?: string
  },
): Promise<void> {
  const { directory, ...rest } = input
  return call("integration connect key", () =>
    client.integration.connect.key({ ...rest, ...loc(directory) }),
  )
}

export function connectIntegrationExternal(
  client: OpenCodeClient,
  input: {
    integrationID: string
    methodID: string
    label?: string
    answer?: Record<string, string | number | boolean | string[]>
    directory?: string
  },
): Promise<void> {
  const { directory, ...rest } = input
  return call("integration connect external", () =>
    client.integration.connect.external({ ...rest, ...loc(directory) }),
  )
}

export function startIntegrationOauth(
  client: OpenCodeClient,
  input: {
    integrationID: string
    methodID: string
    label?: string
    answer?: Record<string, string | number | boolean | string[]>
    directory?: string
  },
): Promise<{ attemptID: string; url: string; instructions: string; mode?: string; time?: any }> {
  const { directory, ...rest } = input
  return call("integration oauth connect", async () => {
    const result = await client.integration.oauth.connect({ ...rest, ...loc(directory) })
    return dataOf<any>(result)
  })
}

export function getIntegrationOauthStatus(
  client: OpenCodeClient,
  input: { integrationID: string; attemptID: string; directory?: string },
): Promise<any> {
  const { directory, ...rest } = input
  return call("integration oauth status", async () => {
    const result = await client.integration.oauth.status({ ...rest, ...loc(directory) })
    return dataOf<any>(result)
  })
}

export function completeIntegrationOauth(
  client: OpenCodeClient,
  input: { integrationID: string; attemptID: string; code?: string; directory?: string },
): Promise<void> {
  const { directory, ...rest } = input
  return call("integration oauth complete", () =>
    client.integration.oauth.complete({ ...rest, ...loc(directory) }),
  )
}

export function cancelIntegrationOauth(
  client: OpenCodeClient,
  input: { integrationID: string; attemptID: string; directory?: string },
): Promise<void> {
  const { directory, ...rest } = input
  return call("integration oauth cancel", () =>
    client.integration.oauth.cancel({ ...rest, ...loc(directory) }),
  )
}

export function startIntegrationCommand(
  client: OpenCodeClient,
  input: { integrationID: string; methodID: string; label?: string; directory?: string },
): Promise<{ attemptID: string; time?: any }> {
  const { directory, ...rest } = input
  return call("integration command connect", async () => {
    const result = await client.integration.command.connect({ ...rest, ...loc(directory) })
    return dataOf<any>(result)
  })
}

export function getIntegrationCommandStatus(
  client: OpenCodeClient,
  input: { integrationID: string; attemptID: string; directory?: string },
): Promise<any> {
  const { directory, ...rest } = input
  return call("integration command status", async () => {
    const result = await client.integration.command.status({ ...rest, ...loc(directory) })
    return dataOf<any>(result)
  })
}

export function cancelIntegrationCommand(
  client: OpenCodeClient,
  input: { integrationID: string; attemptID: string; directory?: string },
): Promise<void> {
  const { directory, ...rest } = input
  return call("integration command cancel", () =>
    client.integration.command.cancel({ ...rest, ...loc(directory) }),
  )
}

/* -------------------------------------------------------------------------- */
/* Permissions                                                                */
/* -------------------------------------------------------------------------- */

export interface EngineSavedPermission {
  id: string
  projectID: string
  action: string
  resource: string
  time: { created: number; updated: number }
}

export interface EnginePermissionRequest {
  id: string
  sessionID: string
  action: string
  resources: string[]
  save?: string[]
  metadata?: Record<string, unknown>
  source?: { type?: string; messageID?: string; id?: string }
  message?: string
}

export function listSavedPermissions(
  client: OpenCodeClient,
  projectID?: string,
): Promise<EngineSavedPermission[]> {
  return call("saved permission list", async () => {
    const result = await client.permission.saved.list(projectID ? { projectID } : {})
    return (dataOf<EngineSavedPermission[]>(result) ?? []) as EngineSavedPermission[]
  })
}

export function updateSavedPermission(
  client: OpenCodeClient,
  id: string,
  patch: { action?: string; resource?: string },
): Promise<EngineSavedPermission> {
  return call("saved permission update", () =>
    client.permission.saved.update({ id, ...patch }),
  )
}

export function removeSavedPermission(client: OpenCodeClient, id: string): Promise<void> {
  return call("saved permission remove", () => client.permission.saved.remove({ id }))
}

export function listPendingPermissions(
  client: OpenCodeClient,
  directory?: string,
): Promise<EnginePermissionRequest[]> {
  return call("pending permission list", async () => {
    const result = await client.permission.request.list(loc(directory))
    return (dataOf<EnginePermissionRequest[]>(result) ?? []) as EnginePermissionRequest[]
  })
}

/* -------------------------------------------------------------------------- */
/* Secrets                                                                    */
/* -------------------------------------------------------------------------- */

export interface EngineSecretSummary {
  id: string
  name: string
  scope: "global" | "project"
  projectID?: string
  timeCreated: number
  timeUpdated: number
}

export function listSecrets(
  client: OpenCodeClient,
  options?: { projectID?: string; scope?: "global" | "project" },
): Promise<EngineSecretSummary[]> {
  return call("secret list", async () => {
    const result = await (client.experimental as any).secret.list(options ?? {})
    return Array.isArray(result) ? (result as EngineSecretSummary[]) : []
  })
}

export function setSecret(
  client: OpenCodeClient,
  input: { name: string; value: string; scope: "global" | "project"; projectID?: string },
): Promise<EngineSecretSummary> {
  return call("secret set", () => (client.experimental as any).secret.set(input))
}

export function removeSecret(
  client: OpenCodeClient,
  input: { name: string; scope: "global" | "project"; projectID?: string },
): Promise<void> {
  return call("secret remove", () => (client.experimental as any).secret.remove(input))
}

/* -------------------------------------------------------------------------- */
/* Web search                                                                 */
/* -------------------------------------------------------------------------- */

export interface EngineWebSearchProvider {
  id: string
  name: string
}

export interface EngineWebSearchResult {
  url: string
  title?: string
  content?: string
  time?: { published?: number }
}

export function listWebSearchProviders(
  client: OpenCodeClient,
  directory?: string,
): Promise<EngineWebSearchProvider[]> {
  return call("websearch providers", async () => {
    const result = await client.websearch.providers(loc(directory))
    return (dataOf<EngineWebSearchProvider[]>(result) ?? []) as EngineWebSearchProvider[]
  })
}

export function runWebSearch(
  client: OpenCodeClient,
  directory: string | undefined,
  query: string,
  providerID?: string,
): Promise<{ providerID: string; results: EngineWebSearchResult[] }> {
  return call("websearch query", async () => {
    const result = await client.websearch.query({
      ...loc(directory),
      query,
      ...(providerID ? { providerID } : {}),
    })
    return dataOf<{ providerID: string; results: EngineWebSearchResult[] }>(result)
  })
}

/* -------------------------------------------------------------------------- */
/* Jobs / shells                                                              */
/* -------------------------------------------------------------------------- */

export interface EngineJob {
  kind: "shell" | "subagent" | "image" | "video" | "codemode" | string
  id: string
  sessionID: string
  status: "running" | "completed" | "error" | "cancelled" | string
  title?: string
  time: { started: number; completed?: number }
  shellID?: string
  command?: string
  childSessionID?: string
  agent?: string
  description?: string
  path?: string
  model?: string
}

export interface EngineShellInfo {
  id: string
  status: "running" | "exited" | "timeout" | "killed" | string
  command: string
  cwd: string
  shell: string
  file?: string
  pid?: number
  exit?: number
  signal?: string
  time: { started: number; completed?: number }
}

export function listJobs(
  client: OpenCodeClient,
  filter?: {
    sessionID?: string
    kind?: "shell" | "subagent" | "image" | "video" | "codemode"
    status?: "running" | "completed" | "error" | "cancelled"
    descendants?: boolean
  },
): Promise<EngineJob[]> {
  return call("job list", async () => {
    const result = await (client.experimental as any).job.list(filter ?? {})
    return Array.isArray(result) ? (result as EngineJob[]) : []
  })
}

export function cancelJob(client: OpenCodeClient, id: string): Promise<void> {
  return call("job cancel", () => (client.experimental as any).job.cancel({ id }))
}

export function listShells(
  client: OpenCodeClient,
  directory?: string,
): Promise<EngineShellInfo[]> {
  return call("shell list", async () => {
    const result = await client.shell.list(loc(directory))
    return (dataOf<EngineShellInfo[]>(result) ?? []) as EngineShellInfo[]
  })
}

export function getShellOutput(
  client: OpenCodeClient,
  directory: string | undefined,
  id: string,
  cursor?: number,
  limit?: number,
): Promise<{ output: string; cursor: number; size: number; truncated: boolean }> {
  return call("shell output", async () => {
    const result = await client.shell.output({
      ...loc(directory),
      id,
      ...(cursor !== undefined ? { cursor } : {}),
      ...(limit !== undefined ? { limit } : {}),
    })
    return dataOf<any>(result)
  })
}

export function removeShell(
  client: OpenCodeClient,
  directory: string | undefined,
  id: string,
): Promise<void> {
  return call("shell remove", () => client.shell.remove({ ...loc(directory), id }))
}

/* -------------------------------------------------------------------------- */
/* Context usage / chat                                                       */
/* -------------------------------------------------------------------------- */

export interface EngineContextBucketItem {
  id: string
  label: string
  tokens: number
  chars?: number
  ref?: Record<string, unknown>
}

export interface EngineContextBucket {
  id: string
  tokens: number
  count: number
  items: EngineContextBucketItem[]
  inTok?: number
  outTok?: number
}

export interface EngineContextUsage {
  sessionID: string
  throughSeq: number
  compacted: boolean
  compactionCount: number
  estimatedTotal: number
  window: {
    measured: number
    limit: number
    compactionTrigger?: number
    reserve?: number
    lastOutput: number
    lastReasoning: number
    model?: { id: string; providerID: string }
  }
  cache: {
    last: { input: number; cacheRead: number; cacheWrite: number }
    session: { input: number; cacheRead: number; cacheWrite: number }
    misses: number
  }
  media: { count: number; bytes: number }
  prompt: {
    source: string
    system: Array<{ label: string; source?: string; chars?: number; tokens: number }>
    tools: Array<{ label: string; source?: string; chars?: number; tokens: number }>
  }
  buckets: EngineContextBucket[]
  steps: Array<{
    seq: number
    messageID: string
    prompt: number
    input: number
    output: number
    reasoning: number
    cacheRead: number
    cacheWrite: number
    delta: number
    primary?: string
    label: string
  }>
}

export function getContextUsage(
  client: OpenCodeClient,
  sessionID: string,
): Promise<EngineContextUsage> {
  return call("context usage", () =>
    (client.experimental as any).session.contextUsage({ sessionID }),
  )
}

export function getContextRaw(client: OpenCodeClient, sessionID: string): Promise<any> {
  return call("context raw", () =>
    (client.experimental as any).session.contextRaw({ sessionID }),
  )
}

export interface PromptFileInput {
  uri: string
  name?: string
  description?: string
  source?: { type: "inline" } | { type: "uri"; uri: string }
}

export function sendPrompt(
  client: OpenCodeClient,
  sessionID: string,
  input: {
    text: string
    files?: PromptFileInput[]
    delivery?: "steer" | "queue"
    agents?: Array<{ name: string }>
    skills?: Array<{ id: string }>
  },
): Promise<any> {
  return call("session prompt", () =>
    client.session.prompt({ sessionID, ...input } as any),
  )
}

export interface EngineInboxItem {
  id: string
  sessionID: string
  type: string
  delivery: "steer" | "queue" | string
  time?: { created: number }
  payload?: { text?: string; description?: string; [key: string]: unknown }
}

export function listInbox(client: OpenCodeClient, sessionID: string): Promise<EngineInboxItem[]> {
  return call("session inbox list", async () => {
    const result = await client.session.inbox.list({ sessionID })
    return Array.isArray(result) ? (result as EngineInboxItem[]) : []
  })
}

export function cancelInboxItem(
  client: OpenCodeClient,
  sessionID: string,
  inboxID: string,
): Promise<void> {
  return call("session inbox cancel", () =>
    client.session.inbox.cancel({ sessionID, inboxID }),
  )
}

export function updateInboxItem(
  client: OpenCodeClient,
  sessionID: string,
  inboxID: string,
  delivery: "steer" | "queue",
): Promise<void> {
  return call("session inbox update", () =>
    client.session.inbox.update({ sessionID, inboxID, delivery }),
  )
}

export interface EngineInstructionEntry {
  key: string
  value: unknown
}

export function listSessionInstructions(
  client: OpenCodeClient,
  sessionID: string,
): Promise<EngineInstructionEntry[]> {
  return call("session instructions list", async () => {
    const result = await (client.experimental as any).session.instructions.entry.list({
      sessionID,
    })
    return Array.isArray(result) ? (result as EngineInstructionEntry[]) : []
  })
}

export function putSessionInstruction(
  client: OpenCodeClient,
  sessionID: string,
  key: string,
  value: unknown,
): Promise<void> {
  return call("session instructions put", () =>
    (client.experimental as any).session.instructions.entry.put({ sessionID, key, value }),
  )
}

export function removeSessionInstruction(
  client: OpenCodeClient,
  sessionID: string,
  key: string,
): Promise<void> {
  return call("session instructions remove", () =>
    (client.experimental as any).session.instructions.entry.remove({ sessionID, key }),
  )
}

/* -------------------------------------------------------------------------- */
/* Session transfer / move                                                    */
/* -------------------------------------------------------------------------- */

export function exportSession(
  client: OpenCodeClient,
  sessionID: string,
  sanitize?: boolean,
): Promise<{ info: any; messages: any[] }> {
  return call("session export", () =>
    (client.experimental as any).session.export({
      sessionID,
      ...(sanitize !== undefined ? { sanitize } : {}),
    }),
  )
}

export function importSession(
  client: OpenCodeClient,
  data: { info: any; messages: any[] },
  directory?: string,
): Promise<any> {
  return call("session import", () =>
    (client.experimental as any).session.import({
      info: data.info,
      messages: data.messages,
      ...(directory ? { location: { directory } } : {}),
    }),
  )
}

export function moveSession(
  client: OpenCodeClient,
  sessionID: string,
  directory: string,
): Promise<void> {
  return call("session move", () => client.session.move({ sessionID, directory }))
}

/* -------------------------------------------------------------------------- */
/* VCS / projects / agents                                                    */
/* -------------------------------------------------------------------------- */

export interface EngineVcsInfo {
  provider?: string
  branch?: { current?: string; default?: string }
}

export interface EngineVcsBase {
  name: string
  ref: string
  source: "reflog" | "default" | string
}

export function getVcsInfo(client: OpenCodeClient, directory?: string): Promise<EngineVcsInfo> {
  return call("vcs get", async () => {
    const result = await client.vcs.get(loc(directory))
    return (dataOf<EngineVcsInfo>(result) ?? {}) as EngineVcsInfo
  })
}

export function listVcsBranches(
  client: OpenCodeClient,
  directory?: string,
  search?: string,
  limit?: number,
): Promise<string[]> {
  return call("vcs branch list", async () => {
    const result = await client.vcs.branch.list({
      ...loc(directory),
      ...(search ? { search } : {}),
      ...(limit ? { limit } : {}),
    })
    const data = dataOf<string[] | null>(result)
    return Array.isArray(data) ? data : []
  })
}

export function getVcsBase(
  client: OpenCodeClient,
  directory?: string,
): Promise<EngineVcsBase | null> {
  return call("vcs base", async () => {
    const result = await client.vcs.base(loc(directory))
    return (dataOf<EngineVcsBase | null>(result) ?? null) as EngineVcsBase | null
  })
}

export function initVcs(client: OpenCodeClient, directory?: string): Promise<void> {
  return call("vcs init", () => client.vcs.init(loc(directory)))
}

export function updateProject(
  client: OpenCodeClient,
  input: {
    projectID: string
    name?: string
    icon?: { url?: string; override?: string; color?: string }
    commands?: { start?: string }
  },
): Promise<any> {
  return call("project update", () => client.project.update(input))
}

export function getAgent(
  client: OpenCodeClient,
  agentID: string,
  directory?: string,
): Promise<any> {
  return call("agent get", async () => {
    const result = await client.agent.get({ agentID, ...loc(directory) })
    return dataOf<any>(result)
  })
}

export function updateEngineConfig(
  client: OpenCodeClient,
  input: {
    shell?: string | null
    agents?: Record<string, { model?: string | null }>
    experimental?: { mcp_apps?: boolean | null; env_secrets?: boolean | null }
  },
): Promise<void> {
  return call("config update", () => (client.experimental as any).config.update(input))
}
