import { create } from "zustand"
import type {
  AgentChoice,
  Approval,
  AutomationItem,
  DiffFile,
  EngineCommand,
  EngineConfigState,
  EngineSkill,
  EngineStats,
  EngineStatus,
  FormQuestionField,
  GitCommitInfo,
  McpServerInfo,
  Message,
  ModelChoice,
  Need,
  PlanStep,
  PluginItem,
  ProjectItem,
  Task,
  TaskStatus,
  TerminalLine,
  ToolCall,
  ToolKind,
  View,
  WorkbenchTab,
  Workspace,
  WorktreeItem,
} from "../data/types"
import {
  addMcp,
  cancelForm as cancelEngineForm,
  checkPlugins,
  compactSession,
  connectMcp,
  createAutomation as createEngineAutomation,
  createClient,
  createSession,
  createWorktree,
  deleteAutomation as deleteEngineAutomation,
  deleteSession,
  disconnectMcp,
  forkSession,
  getConfig,
  getMessages,
  interrupt,
  listAgents,
  listAutomations,
  listCommands,
  listForms,
  listMcp,
  listModels,
  listPlugins,
  listProjects,
  listSessions,
  listShells,
  listSkills,
  listWorktrees,
  pauseAutomation,
  prompt as promptSession,
  probeConnection,
  removeMcp,
  removeWorktree as removeEngineWorktree,
  replyForm as replyEngineForm,
  replyPermission,
  resumeAutomation,
  runAutomation,
  runCommand as runEngineCommand,
  sessionDiff,
  sessionStats,
  startLocalEngine,
  subscribe,
  switchAgent,
  switchModel,
  updateConfig,
  updatePlugin as updateEnginePlugin,
  updateSession,
  vcsDiff,
  writeWorkspaceFile,
} from "../engine/opencode"
import {
  cancelInboxItem as cancelEngineInboxItem,
  listInbox,
  sendPrompt,
  updateInboxItem as updateEngineInboxItem,
  type EngineInboxItem,
  type PromptFileInput,
} from "../engine/extras"
import { parsePatchFiles } from "../diff/parse"
import { readAccessMode, writeAccessMode, type AccessMode } from "../engine/accessMode"
import {
  gitCommit,
  gitRevertFile,
  gitStageFile,
  gitUnstageFile,
  workspaceGitInfo,
} from "../engine/git"
import { extractPlanFromEngineMessages, extractPlanSteps, isPlanTool } from "../engine/plan"
import { emitEngineEvent } from "../engine/eventBus"
import { notifyDesktop, primeNotifications } from "../notifications"
import {
  deleteReviewComment as deletePersistedReviewComment,
  dismissNeed as persistDismissedNeed,
  listDismissedNeedIds,
  listPinnedTaskIds,
  listReviewComments,
  restoreNeed as restorePersistedNeed,
  saveReviewComment,
  setTaskPinned,
} from "../db/vulcan"
import type { ReviewComment } from "../db/types"
import { inTauri } from "../tauri"
import {
  isBundledEngineSkill,
  providerDisplayId,
  providerDisplayName,
  scrubEngineBrand,
} from "../../features/settings/displayHelpers"

const id = () => {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID()
  return `id-${Date.now()}-${Math.random().toString(16).slice(2)}`
}

const nowIso = (value?: number) => new Date(value ?? Date.now()).toISOString()

const messageOf = (error: unknown) =>
  scrubEngineBrand(error instanceof Error ? error.message : String(error))

export interface SendMessageOptions {
  files?: PromptFileInput[]
  delivery?: "steer" | "queue"
}

const attachmentName = (file: PromptFileInput) => {
  const explicit = file.name?.trim()
  if (explicit) return explicit
  const withoutQuery = (file.uri.split(/[?#]/, 1)[0] ?? file.uri).replace(/\/+$/, "")
  const segment = withoutQuery.split("/").pop() ?? ""
  try {
    return decodeURIComponent(segment) || file.uri
  } catch {
    return segment || file.uri
  }
}

const baseName = (path: string) => {
  const parts = path.split(/[\\/]/).filter(Boolean)
  return parts[parts.length - 1] ?? "workspace"
}

const normalizePath = (value: string) =>
  value.replace(/\\/g, "/").replace(/\/+$/, "").toLowerCase()

const reviewNeedId = (taskId: string) => `need-review-${taskId}`
const failedNeedId = (taskId: string) => `need-failed-${taskId}`
const formNeedId = (formId: string) => `need-form-${formId}`
const approvalNeedId = (permissionId: string) => `need-${permissionId}`

let liveClient: any = null
let liveAbort: AbortController | null = null

/** The live engine client, for feature views that call engine APIs directly. */
export function getLiveClient(): any {
  return liveClient
}
const toolNames = new Map<string, string>()
const dismissedNeedIds = new Set<string>()
const notifiedNeedIds = new Set<string>()

function stopLiveSubscription() {
  liveAbort?.abort()
  liveAbort = null
}

type LiveClient = any

/**
 * The engine prints its listening line slightly before the HTTP listener is
 * fully warmed up on a cold start, so probe a few times before declaring the
 * connection dead.
 */
async function probeEngine(connection: Parameters<typeof probeConnection>[0]): Promise<boolean> {
  for (let attempt = 0; attempt < 10; attempt += 1) {
    if (await probeConnection(connection)) return true
    await new Promise((resolve) => setTimeout(resolve, 200))
  }
  return false
}

/**
 * The provider/model catalog is populated after the HTTP listener comes up.
 * Retry for a few seconds so a cold start does not leave the composer without
 * a model picker. An empty catalog is not fatal: agents and sessions still
 * work, and the UI reports that no models are available.
 */
async function loadEngineModels(
  client: LiveClient,
  directory: string,
): Promise<ModelChoice[]> {
  for (let attempt = 0; attempt < 20; attempt += 1) {
    const response = await listModels(client, directory).catch(() => null)
    const models: ModelChoice[] = (response?.data ?? [])
      .filter((model: any) => model.enabled !== false && (!model.type || model.type === "chat"))
      .map((model: any) => ({
        id: model.id,
        providerID: model.providerID,
        label: scrubEngineBrand(model.name ?? model.id ?? ""),
        provider: providerDisplayName({ providerID: model.providerID }),
      }))
    if (models.length > 0) return models
    await new Promise((resolve) => setTimeout(resolve, 400))
  }
  return []
}

interface VulcanState {
  view: View
  activeTaskId: string
  workbenchOpen: boolean
  workbenchTab: WorkbenchTab
  sidebarOpen: boolean
  terminalOpen: boolean
  history: string[]
  historyIndex: number
  commandOpen: boolean
  model: string
  modelProvider: string
  models: ModelChoice[]
  agents: AgentChoice[]
  tasks: Task[]
  workspaces: Workspace[]
  pinnedTaskIds: string[]
  needs: Need[]
  messages: Record<string, Message[]>
  plans: Record<string, PlanStep[]>
  inboxes: Record<string, EngineInboxItem[]>
  diffs: Record<string, DiffFile[]>
  terminals: Record<string, TerminalLine[]>
  engine: EngineStatus
  engineBusy: boolean
  engineError: string | null
  engineSessionId: string | null
  /** Project folder the engine serves; empty until the first connection. */
  workspacePath: string
  accessMode: AccessMode

  // Review / git
  reviewComments: Record<string, ReviewComment[]>
  commits: Record<string, GitCommitInfo[]>
  reviewBusy: boolean

  // Engine surfaces (settings, sidebar, worktrees)
  commands: EngineCommand[]
  skills: EngineSkill[]
  mcpServers: McpServerInfo[]
  plugins: PluginItem[]
  automations: AutomationItem[]
  projects: ProjectItem[]
  worktrees: WorktreeItem[]
  engineStats: EngineStats | null
  configShells: string[]
  configState: EngineConfigState
  projectId: string | null
  settingsLoading: boolean
  settingsBusy: boolean
  settingsError: string | null
  settingsMessage: string | null
  actionStatus: string | null
  actionError: string | null

  setView: (view: View) => void
  openTask: (taskId: string) => void
  hydrateTask: (taskId: string) => Promise<void>
  toggleWorkbench: () => void
  setWorkbenchOpen: (open: boolean) => void
  setWorkbenchTab: (tab: WorkbenchTab) => void
  setSidebarOpen: (open: boolean) => void
  toggleSidebar: () => void
  setTerminalOpen: (open: boolean) => void
  toggleTerminal: () => void
  goBack: () => void
  goForward: () => void
  setCommandOpen: (open: boolean) => void
  setModel: (model: string) => void
  setEngine: (engine: EngineStatus) => void
  setAccessMode: (mode: AccessMode) => void
  bootstrapEngine: (directory?: string) => Promise<void>
  openWorkspace: () => Promise<void>
  refreshDiff: (taskId: string) => Promise<void>
  refreshGit: () => Promise<void>
  clearActionStatus: () => void

  // Chat
  sendMessage: (taskId: string, text: string, options?: SendMessageOptions) => void
  refreshInbox: (taskId: string) => Promise<void>
  cancelInboxItem: (taskId: string, inboxID: string) => Promise<void>
  setInboxDelivery: (
    taskId: string,
    inboxID: string,
    delivery: "steer" | "queue",
  ) => Promise<void>
  stopTask: (taskId: string) => void
  retryTask: (taskId: string) => void
  setAgent: (agentId: string) => Promise<void>
  renameTask: (taskId: string, title: string) => Promise<void>
  forkTask: (taskId: string) => Promise<void>
  archiveTask: (taskId: string) => Promise<void>
  deleteTask: (taskId: string) => Promise<void>
  togglePinnedTask: (taskId: string) => Promise<void>
  compactTask: (taskId: string) => Promise<void>
  runCommand: (taskId: string, name: string, text: string) => Promise<void>
  createTask: (title: string, options?: { directory?: string; worktree?: boolean }) => void

  // Needs
  approveApproval: (taskId: string, approvalId: string, mode?: "once" | "always") => void
  denyApproval: (taskId: string, approvalId: string) => void
  replyForm: (
    needId: string,
    answer: Record<string, string | number | boolean | string[]>,
  ) => Promise<void>
  cancelForm: (needId: string, message?: string) => Promise<void>
  resolveNeed: (needId: string) => void
  dismissNeed: (needId: string) => void
  acceptReview: (taskId: string) => void

  // Review / git
  commitChanges: (taskId: string, message: string, files?: string[]) => Promise<void>
  revertFile: (taskId: string, file: string) => Promise<void>
  stageFile: (taskId: string, file: string) => Promise<void>
  unstageFile: (taskId: string, file: string) => Promise<void>
  loadReviewComments: (taskId: string) => Promise<void>
  addReviewComment: (
    taskId: string,
    path: string,
    body: string,
    line?: number,
  ) => Promise<void>
  removeReviewComment: (taskId: string, commentId: string) => Promise<void>
  sendReviewComments: (taskId: string, summary?: string) => Promise<void>
  saveFile: (taskId: string, path: string, content: string) => Promise<boolean>

  // Engine settings surfaces
  refreshSettings: () => Promise<void>
  clearSettingsStatus: () => void
  refreshStats: (range?: { from?: number; to?: number }) => Promise<void>
  refreshWorktrees: () => Promise<void>
  syncSessionsFromEngine: () => Promise<void>
  setEngineShell: (shell: string) => Promise<void>
  addMcpServer: (input: {
    name: string
    type: "local" | "remote"
    command?: string
    url?: string
  }) => Promise<void>
  removeMcpServer: (name: string) => Promise<void>
  connectMcpServer: (name: string) => Promise<void>
  disconnectMcpServer: (name: string) => Promise<void>
  checkPluginUpdates: () => Promise<void>
  updatePlugin: (id: string) => Promise<void>
  createAutomation: (input: {
    name: string
    schedule:
      | { type: "every"; every: string }
      | { type: "cron"; cron: string }
      | { type: "at"; at: string }
    action: { type: "prompt"; prompt: string } | { type: "shell"; command: string }
    sessionID?: string
  }) => Promise<void>
  pauseAutomation: (automationID: string) => Promise<void>
  resumeAutomation: (automationID: string) => Promise<void>
  runAutomation: (automationID: string) => Promise<void>
  deleteAutomation: (automationID: string) => Promise<void>
  createWorktreeTask: (input: {
    name?: string
    branch?: string
    title?: string
  }) => Promise<void>
  removeWorktree: (directory: string) => Promise<void>
}

function updateApproval(
  messages: Record<string, Message[]>,
  taskId: string,
  approvalId: string,
  status: Approval["status"],
): Record<string, Message[]> {
  const list = messages[taskId] ?? []
  return {
    ...messages,
    [taskId]: list.map((message) => {
      if (!message.approval || message.approval.id !== approvalId) return message
      return {
        ...message,
        approval: { ...message.approval, status },
        tools: message.tools?.map((tool) =>
          tool.id === message.approval?.toolCallId
            ? { ...tool, status: status === "allowed" ? "done" : "failed" }
            : tool,
        ),
      }
    }),
  }
}

function sessionStatus(session: any): TaskStatus {
  const busy = session?.time?.busy
  const idle = session?.time?.idle
  if (typeof busy === "number" && (typeof idle !== "number" || busy > idle)) return "running"
  if (session?.outcome === "failed") return "failed"
  if (session?.outcome === "interrupted") return "paused"
  if (session?.outcome === "succeeded") return "ready_for_review"
  return "idle"
}

function mapSessionTask(
  session: any,
  workspaceId: string,
  directory: string,
  worktree = false,
): Task {
  const tokens =
    (session?.tokens?.input ?? 0) +
    (session?.tokens?.output ?? 0) +
    (session?.tokens?.reasoning ?? 0)
  const updated = session?.time?.updated ?? session?.time?.created ?? Date.now()
  return {
    id: session.id,
    sessionId: session.id,
    directory,
    workspaceId,
    title: session.title?.trim() || "Live session",
    goal: session.title?.trim() || "Private Vulcan session",
    status: sessionStatus(session),
    agent: session.agent ?? "build",
    model: session.model?.id ?? "",
    progress: 0,
    elapsed: "",
    cost: session.cost ?? 0,
    tokens,
    updatedAt: nowIso(updated),
    parentSessionId: session.parentID,
    worktree,
    projectId: session.projectID,
  }
}

function toolKind(name: string): ToolKind {
  const value = name.toLowerCase()
  if (value.includes("read")) return "read"
  if (value.includes("edit") || value.includes("patch")) return "edit"
  if (value.includes("write")) return "write"
  if (value.includes("bash") || value.includes("shell")) return "bash"
  if (value.includes("grep") || value.includes("glob") || value.includes("search")) return "search"
  if (value.includes("web")) return "web"
  return "task"
}

function toolTarget(input: any): string {
  return (
    input?.filePath ??
    input?.file_path ??
    input?.path ??
    input?.command ??
    input?.pattern ??
    input?.query ??
    input?.url ??
    input?.description ??
    ""
  )
}

function mapToolPart(part: any): ToolCall {
  const state = part.state ?? {}
  const status: ToolCall["status"] =
    state.status === "completed"
      ? "done"
      : state.status === "error"
        ? "failed"
        : "running"
  const content = Array.isArray(state.content) ? state.content : []
  const detail =
    content
      .map((item: any) => (item.type === "text" ? item.text : item.uri ?? ""))
      .filter(Boolean)
      .join("\n") ||
    state.error?.message ||
    (typeof state.output === "string" ? state.output : "")
  const created = part.time?.created
  const completed = part.time?.completed
  const duration =
    typeof created === "number" && typeof completed === "number"
      ? `${Math.max(0, Math.round((completed - created) / 100) / 10).toFixed(1)}s`
      : undefined

  return {
    id: part.id,
    kind: toolKind(part.name ?? ""),
    title: part.name ?? "Tool",
    target: toolTarget(state.input),
    detail: detail ? String(detail).slice(0, 1200) : undefined,
    status,
    duration,
    additions: state.metadata?.additions,
    deletions: state.metadata?.deletions,
  }
}

function mapEngineMessages(messages: any[]): Message[] {
  const result: Message[] = []
  const ordered = [...(messages ?? [])].sort(
    (left, right) => (left?.time?.created ?? 0) - (right?.time?.created ?? 0),
  )
  for (const message of ordered) {
    if (message?.type === "user") {
      result.push({
        id: message.id,
        role: "user",
        content: message.text ?? "",
        createdAt: nowIso(message.time?.created),
      })
      continue
    }

    if (message?.type === "assistant") {
      const content = Array.isArray(message.content) ? message.content : []
      const text = content
        .filter((part: any) => part.type === "text")
        .map((part: any) => part.text)
        .join("")
      const reasoning = content
        .filter((part: any) => part.type === "reasoning")
        .map((part: any) => part.text)
        .join("\n\n")
      const tools = content
        .filter((part: any) => part.type === "tool")
        .map(mapToolPart)
      result.push({
        id: message.id,
        role: "assistant",
        content: text,
        createdAt: nowIso(message.time?.created),
        streaming: !message.time?.completed,
        reasoning: reasoning || undefined,
        tools: tools.length > 0 ? tools : undefined,
        error: Boolean(message.error),
      })
      if (message.error?.message) {
        result.push({
          id: `${message.id}-error`,
          role: "system",
          content: `Engine error: ${scrubEngineBrand(String(message.error.message))}`,
          createdAt: nowIso(message.time?.completed ?? message.time?.created),
          error: true,
        })
      }
      continue
    }

    if (message?.type === "system" || message?.type === "synthetic") {
      const text =
        message.text ??
        (Array.isArray(message.content)
          ? message.content.map((part: any) => part.text ?? "").join("")
          : "")
      if (text) {
        result.push({
          id: message.id,
          role: "system",
          content: text,
          createdAt: nowIso(message.time?.created),
        })
      }
    }
  }
  return result
}

function setTaskStatus(taskId: string, status: TaskStatus) {
  useVulcanStore.setState((state) => ({
    tasks: state.tasks.map((task) =>
      task.id === taskId ? { ...task, status, updatedAt: new Date().toISOString() } : task,
    ),
  }))
}

function ensureAssistant(taskId: string, messageId: string) {
  useVulcanStore.setState((state) => {
    const list = state.messages[taskId] ?? []
    if (list.some((message) => message.id === messageId)) return {}
    const assistant: Message = {
      id: messageId,
      role: "assistant",
      content: "",
      createdAt: new Date().toISOString(),
      streaming: true,
    }
    return { messages: { ...state.messages, [taskId]: [...list, assistant] } }
  })
}

function updateAssistant(
  taskId: string,
  messageId: string,
  patch: Partial<Message> | ((message: Message) => Partial<Message>),
) {
  ensureAssistant(taskId, messageId)
  useVulcanStore.setState((state) => {
    const list = state.messages[taskId] ?? []
    return {
      messages: {
        ...state.messages,
        [taskId]: list.map((message) => {
          if (message.id !== messageId) return message
          return { ...message, ...(typeof patch === "function" ? patch(message) : patch) }
        }),
      },
    }
  })
}

function upsertTool(taskId: string, messageId: string, tool: ToolCall) {
  ensureAssistant(taskId, messageId)
  useVulcanStore.setState((state) => {
    const list = state.messages[taskId] ?? []
    return {
      messages: {
        ...state.messages,
        [taskId]: list.map((message) => {
          if (message.id !== messageId) return message
          const tools = message.tools ?? []
          const exists = tools.some((item) => item.id === tool.id)
          return {
            ...message,
            tools: exists
              ? tools.map((item) => (item.id === tool.id ? { ...item, ...tool } : item))
              : [...tools, tool],
          }
        }),
      },
    }
  })
}

function findTool(taskId: string, messageId: string, toolId: string): ToolCall | undefined {
  const messages = useVulcanStore.getState().messages[taskId] ?? []
  const message = messages.find((item) => item.id === messageId)
  return message?.tools?.find((item) => item.id === toolId)
}

function appendSystem(taskId: string, text: string) {
  useVulcanStore.setState((state) => ({
    messages: {
      ...state.messages,
      [taskId]: [
        ...(state.messages[taskId] ?? []),
        {
          id: id(),
          role: "system",
          content: scrubEngineBrand(text),
          createdAt: new Date().toISOString(),
        },
      ],
    },
  }))
}

function updatePlan(taskId: string, steps: PlanStep[]) {
  if (steps.length === 0) return
  useVulcanStore.setState((state) => {
    const done = steps.filter((step) => step.status === "done").length
    return {
      plans: { ...state.plans, [taskId]: steps },
      tasks: state.tasks.map((task) =>
        task.id === taskId
          ? { ...task, progress: done / steps.length, updatedAt: new Date().toISOString() }
          : task,
      ),
    }
  })
}

/* -------------------------------------------------------------------------- */
/* Needs helpers                                                              */
/* -------------------------------------------------------------------------- */

function needNotificationTitle(kind: Need["kind"]): string {
  switch (kind) {
    case "approval":
      return "Approval needed"
    case "review":
      return "Ready for review"
    case "failed":
      return "Run failed"
    case "question":
      return "Question from the agent"
    default:
      return "Needs you"
  }
}

function upsertNeed(
  need: Need,
  options: { notify?: boolean; taskStatus?: TaskStatus } = {},
) {
  if (dismissedNeedIds.has(need.id)) return
  useVulcanStore.setState((state) => ({
    needs: [need, ...state.needs.filter((item) => item.id !== need.id)],
    tasks: options.taskStatus
      ? state.tasks.map((task) =>
          task.id === need.taskId
            ? { ...task, status: options.taskStatus!, updatedAt: new Date().toISOString() }
            : task,
        )
      : state.tasks,
  }))
  const state = useVulcanStore.getState()
  const background =
    typeof document === "undefined" ||
    document.hidden ||
    state.activeTaskId !== need.taskId ||
    state.view !== "task"
  if (options.notify !== false && background && !notifiedNeedIds.has(need.id)) {
    notifiedNeedIds.add(need.id)
    const body = `${need.title} — ${need.detail}`.replace(/\s+/g, " ").slice(0, 180)
    void notifyDesktop(needNotificationTitle(need.kind), body)
  }
}

function removeNeed(needId: string) {
  useVulcanStore.setState((state) => ({
    needs: state.needs.filter((item) => item.id !== needId),
  }))
}

function forgetDismissed(needId: string) {
  if (!dismissedNeedIds.has(needId)) return
  dismissedNeedIds.delete(needId)
  notifiedNeedIds.delete(needId)
  void restorePersistedNeed(needId).catch(() => undefined)
}

function mapFormFields(fields: unknown): FormQuestionField[] {
  if (!Array.isArray(fields)) return []
  return fields.flatMap((raw): FormQuestionField[] => {
    if (!raw || typeof raw !== "object") return []
    const field = raw as Record<string, any>
    const key = typeof field.key === "string" ? field.key : ""
    if (!key) return []
    const rawType = String(field.type ?? "string")
    const type: FormQuestionField["type"] =
      rawType === "number" ||
      rawType === "integer" ||
      rawType === "boolean" ||
      rawType === "multiselect" ||
      rawType === "external"
        ? rawType
        : "string"
    return [
      {
        key,
        type,
        title: String(field.title ?? field.label ?? key),
        description: typeof field.description === "string" ? field.description : undefined,
        required: Boolean(field.required),
        placeholder: typeof field.placeholder === "string" ? field.placeholder : undefined,
        default: field.default,
        options: Array.isArray(field.options)
          ? field.options.map((option: any) =>
              typeof option === "string"
                ? { value: option, label: option }
                : {
                    value: String(option.value ?? option.label ?? ""),
                    label: String(option.label ?? option.value ?? ""),
                    description:
                      typeof option.description === "string" ? option.description : undefined,
                  },
            )
          : undefined,
        minLength: typeof field.minLength === "number" ? field.minLength : undefined,
        maxLength: typeof field.maxLength === "number" ? field.maxLength : undefined,
        minimum: typeof field.minimum === "number" ? field.minimum : undefined,
        maximum: typeof field.maximum === "number" ? field.maximum : undefined,
        minItems: typeof field.minItems === "number" ? field.minItems : undefined,
        maxItems: typeof field.maxItems === "number" ? field.maxItems : undefined,
        url: typeof field.url === "string" ? field.url : undefined,
      },
    ]
  })
}

/* -------------------------------------------------------------------------- */
/* Settings mappers                                                           */
/* -------------------------------------------------------------------------- */

function mapMcpServer(raw: any): McpServerInfo {
  const statusRaw = raw?.status
  const statusObject = statusRaw && typeof statusRaw === "object" ? statusRaw : { status: statusRaw }
  const rawStatus = String(statusObject.status ?? "unknown").replace("-", "_")
  const status: McpServerInfo["status"] =
    rawStatus === "connected" ||
    rawStatus === "pending" ||
    rawStatus === "disabled" ||
    rawStatus === "failed" ||
    rawStatus === "needs_auth"
      ? rawStatus
      : "unknown"
  const labels: Record<McpServerInfo["status"], string> = {
    connected: "Connected",
    pending: "Connecting",
    disabled: "Disabled",
    failed: "Failed",
    needs_auth: "Needs authentication",
    unknown: "Unknown",
  }
  return {
    name: String(raw?.name ?? "mcp"),
    title: typeof raw?.title === "string" ? raw.title : undefined,
    status,
    statusLabel: labels[status],
    error:
      typeof statusObject.error === "string"
        ? statusObject.error
        : typeof raw?.error === "string"
          ? raw.error
          : undefined,
  }
}

function mapPlugin(raw: any): PluginItem {
  const source = raw?.source ?? {}
  const sourceType: PluginItem["sourceType"] =
    source.type === "builtin" ||
    source.type === "package" ||
    source.type === "local" ||
    source.type === "sdk"
      ? source.type
      : "unknown"
  const target =
    typeof source.target === "string"
      ? source.target
      : typeof source.path === "string"
        ? source.path
        : undefined
  const idValue = String(raw?.id ?? target ?? sourceType)
  const state = raw?.state ?? {}
  const features = Object.entries(raw?.features ?? {})
    .filter(([, enabled]) => Boolean(enabled))
    .map(([name]) => name)
  return {
    id: idValue,
    sourceType,
    sourceLabel:
      sourceType === "builtin"
        ? "Built in"
        : sourceType === "package"
          ? "Package"
          : sourceType === "local"
            ? "Local"
            : sourceType === "sdk"
              ? "SDK"
              : "Unknown",
    target,
    version: typeof source.version === "string" ? source.version : undefined,
    outdated: Boolean(source.outdated),
    updating: Boolean(source.updating),
    status: state.status === "failed" ? "failed" : "active",
    error: typeof state.error === "string" ? state.error : undefined,
    features,
  }
}

function formatAutomationTrigger(trigger: any): string {
  switch (trigger?.type) {
    case "at": {
      const parsed = Date.parse(String(trigger.at ?? ""))
      return Number.isNaN(parsed)
        ? `Once at ${String(trigger.at ?? "")}`
        : `Once at ${new Date(parsed).toLocaleString()}`
    }
    case "every":
      return `Every ${String(trigger.every ?? "")}`
    case "cron":
      return `Cron ${String(trigger.cron ?? "")}`
    case "event":
      return `On ${String(trigger.event ?? "event")}`
    default:
      return "Scheduled"
  }
}

function formatAutomationAction(action: any): string {
  switch (action?.type) {
    case "prompt":
      return `Prompt: ${String(action.prompt ?? "").slice(0, 80)}`
    case "shell":
      return `Shell: ${String(action.command ?? "").slice(0, 80)}`
    case "code":
      return "Code"
    default:
      return "Action"
  }
}

function mapAutomation(raw: any): AutomationItem {
  return {
    id: String(raw?.id ?? ""),
    name: String(raw?.name ?? "Automation"),
    directory: String(raw?.directory ?? ""),
    sessionId: typeof raw?.sessionID === "string" ? raw.sessionID : undefined,
    triggerLabel: formatAutomationTrigger(raw?.trigger),
    actionLabel: formatAutomationAction(raw?.action),
    status:
      raw?.status === "paused" || raw?.status === "done" ? raw.status : "active",
    nextDueAt: typeof raw?.nextDueAt === "number" ? raw.nextDueAt : undefined,
    lastRunAt: typeof raw?.lastRunAt === "number" ? raw.lastRunAt : undefined,
    lastOutcome: typeof raw?.lastOutcome === "string" ? raw.lastOutcome : undefined,
    lastOutput: typeof raw?.lastOutput === "string" ? raw.lastOutput : undefined,
    runCount: typeof raw?.runCount === "number" ? raw.runCount : 0,
    running: Boolean(raw?.running),
  }
}

function mapStats(raw: any): EngineStats | null {
  if (!raw || typeof raw !== "object") return null
  const tokensInfo = raw.tokens ?? {}
  const tokens =
    (tokensInfo.input ?? 0) + (tokensInfo.output ?? 0) + (tokensInfo.reasoning ?? 0)
  return {
    sessions: Number(raw.sessions ?? 0),
    subagents: Number(raw.subagents ?? 0),
    prompts: Number(raw.prompts ?? 0),
    steps: Number(raw.steps ?? 0),
    tokens,
    cost: Number(raw.cost ?? 0),
    activeDays: Number(raw.activeDays ?? 0),
    streak: Number(raw.streak ?? 0),
    models: Array.isArray(raw.models)
      ? raw.models.map((entry: any) => {
          const model = entry?.model
          const usage = entry?.tokens ?? {}
          const providerId =
            typeof model === "object" && model
              ? model.providerID ?? entry?.providerID
              : entry?.providerID
          return {
            model: String(
              typeof model === "string" ? model : model?.id ?? entry?.modelID ?? "unknown",
            ),
            provider:
              typeof providerId === "string" && providerId.trim()
                ? providerDisplayId(providerId)
                : providerId,
            cost: Number(entry?.cost ?? 0),
            tokens:
              (usage.input ?? 0) + (usage.output ?? 0) + (usage.reasoning ?? 0),
          }
        })
      : [],
  }
}

/* -------------------------------------------------------------------------- */
/* Event handling                                                             */
/* -------------------------------------------------------------------------- */

async function finishRun(sessionID: string) {
  const store = useVulcanStore.getState()
  const task = store.tasks.find((item) => item.id === sessionID)
  if (!task) return
  await store.refreshDiff(sessionID)
  const state = useVulcanStore.getState()
  const files = state.diffs[sessionID] ?? []
  setTaskStatus(sessionID, "ready_for_review")
  if (files.length > 0) {
    const names = files.map((file) => file.path)
    upsertNeed(
      {
        id: reviewNeedId(sessionID),
        taskId: sessionID,
        kind: "review",
        title: "Review changes",
        detail: `${files.length} ${files.length === 1 ? "file" : "files"} changed: ${names
          .slice(0, 3)
          .join(", ")}${names.length > 3 ? "…" : ""}`,
        createdAt: new Date().toISOString(),
        urgency: "normal",
        files: names,
      },
      { notify: true },
    )
  }
  void state.refreshGit()
}

function handleEngineEvent(event: any) {
  emitEngineEvent(event)
  const data = event?.data ?? {}
  const store = useVulcanStore.getState()

  switch (event.type) {
    case "vcs.branch.updated":
      void store.refreshGit()
      return
    case "worktree.updated":
      void store.refreshWorktrees()
      return
    case "mcp.status.changed":
    case "plugin.updated":
    case "skill.updated":
    case "command.updated":
    case "config.updated":
      void store.refreshSettings()
      return
    case "form.created": {
      const form = data.form ?? {}
      const sessionID = form.sessionID ?? data.sessionID
      if (!sessionID || !form.id) return
      const fields = mapFormFields(form.fields)
      upsertNeed(
        {
          id: formNeedId(form.id),
          taskId: sessionID,
          kind: "question",
          title: form.title || "The agent has a question",
          detail:
            fields
              .slice(0, 2)
              .map((field) => field.title)
              .join(" · ") || "Answer the agent's question to continue.",
          createdAt: new Date().toISOString(),
          urgency: "high",
          formId: form.id,
          formFields: fields,
        },
        { notify: true, taskStatus: "needs_input" },
      )
      return
    }
    case "form.replied":
    case "form.cancelled": {
      const formID = data.id ?? data.formID
      if (!formID) return
      removeNeed(formNeedId(formID))
      const task = useVulcanStore
        .getState()
        .tasks.find((item) => item.id === (data.sessionID ?? ""))
      if (task?.status === "needs_input") setTaskStatus(task.id, "running")
      return
    }
    case "session.inbox.enqueued":
    case "session.inbox.delivered":
    case "session.inbox.cancelled":
    case "session.inbox.delivery.changed": {
      const inboxSessionID =
        data.sessionID ?? data.session?.id ?? data.inbox?.sessionID ?? data.item?.sessionID
      if (!inboxSessionID) return
      void store.refreshInbox(inboxSessionID)
      return
    }
  }

  const sessionID = data.sessionID ?? data.session?.id
  if (!sessionID) return
  const task = store.tasks.find((item) => item.id === sessionID)
  if (!task) return

  switch (event.type) {
    case "session.text.started":
    case "session.text.delta":
    case "session.text.ended": {
      const messageID = data.assistantMessageID
      if (!messageID) return
      if (event.type === "session.text.started") {
        ensureAssistant(sessionID, messageID)
        return
      }
      if (event.type === "session.text.delta") {
        updateAssistant(sessionID, messageID, (message) => ({
          content: message.content + (data.delta ?? ""),
          streaming: true,
        }))
        return
      }
      updateAssistant(sessionID, messageID, {
        content: data.text ?? "",
        streaming: false,
      })
      return
    }

    case "session.reasoning.started":
    case "session.reasoning.delta":
    case "session.reasoning.ended": {
      const messageID = data.assistantMessageID
      if (!messageID) return
      if (event.type === "session.reasoning.started") {
        ensureAssistant(sessionID, messageID)
        return
      }
      if (event.type === "session.reasoning.delta") {
        updateAssistant(sessionID, messageID, (message) => ({
          reasoning: (message.reasoning ?? "") + (data.delta ?? ""),
        }))
        return
      }
      updateAssistant(sessionID, messageID, { reasoning: data.text ?? "" })
      return
    }

    case "session.tool.input.started": {
      if (data.id && data.name) toolNames.set(`${sessionID}:${data.id}`, String(data.name))
      return
    }

    case "session.tool.called": {
      const messageID = data.assistantMessageID
      const toolId = data.id ?? id()
      if (!messageID) return
      const name = String(data.name ?? toolNames.get(`${sessionID}:${toolId}`) ?? "Tool")
      const existing = findTool(sessionID, messageID, toolId)
      const input = data.input ?? data.state?.input
      upsertTool(sessionID, messageID, {
        id: toolId,
        kind: toolKind(name),
        title: name,
        target: toolTarget(input) || existing?.target,
        detail: existing?.detail,
        status: "running",
        additions: existing?.additions,
        deletions: existing?.deletions,
      })
      if (isPlanTool(name)) {
        const steps = extractPlanSteps(input)
        if (steps) updatePlan(sessionID, steps)
      }
      return
    }

    case "session.tool.success":
    case "session.tool.failed":
    case "session.tool.progress": {
      const messageID = data.assistantMessageID
      const toolId = data.id ?? id()
      if (!messageID) return
      const existing = findTool(sessionID, messageID, toolId)
      const name = String(
        data.name ?? toolNames.get(`${sessionID}:${toolId}`) ?? existing?.title ?? "Tool",
      )
      const status: ToolCall["status"] =
        event.type === "session.tool.success"
          ? "done"
          : event.type === "session.tool.failed"
            ? "failed"
            : "running"
      const content = Array.isArray(data.content) ? data.content : []
      const detail =
        content
          .map((item: any) => (item.type === "text" ? item.text : item.uri ?? ""))
          .filter(Boolean)
          .join("\n") ||
        data.error?.message ||
        existing?.detail
      upsertTool(sessionID, messageID, {
        id: toolId,
        kind: toolKind(name),
        title: name,
        target: toolTarget(data.input ?? data.state?.input) || existing?.target,
        detail: detail ? String(detail).slice(0, 1200) : undefined,
        status,
        additions: data.metadata?.additions ?? existing?.additions,
        deletions: data.metadata?.deletions ?? existing?.deletions,
      })
      if (isPlanTool(name) && (event.type === "session.tool.success" || event.type === "session.tool.progress")) {
        const steps = extractPlanSteps(data.metadata) ?? extractPlanSteps(data.content)
        if (steps) updatePlan(sessionID, steps)
      }
      if (event.type === "session.tool.success") {
        const kind = toolKind(name)
        if (kind === "edit" || kind === "write") {
          void store.refreshDiff(sessionID)
          void store.refreshGit()
        }
      }
      return
    }

    case "permission.asked": {
      const permissionID = data.id
      const target = Array.isArray(data.resources) ? data.resources[0] ?? "" : ""
      const action = String(data.action ?? "action")
      const title = `Allow ${action}`
      const approval: Approval = {
        id: permissionID,
        permissionId: permissionID,
        title,
        target,
        risk: "medium",
        status: "pending",
        action,
      }
      const messageID = data.messageID ?? data.source?.messageID ?? `permission-${permissionID}`
      ensureAssistant(sessionID, messageID)
      // Full-access mode answers the engine immediately with `always`; the
      // card is still recorded so the transcript shows what was approved.
      const fullAccess = store.accessMode === "full" && Boolean(liveClient)
      updateAssistant(sessionID, messageID, (message) => ({
        approval: fullAccess ? { ...approval, status: "allowed" } : approval,
        tools: message.tools,
        streaming: message.streaming,
      }))
      if (fullAccess) {
        void replyPermission(liveClient, sessionID, permissionID, "always").catch(
          (error: unknown) => {
            useVulcanStore.setState({ engineError: messageOf(error) })
          },
        )
        return
      }
      upsertNeed(
        {
          id: approvalNeedId(permissionID),
          taskId: sessionID,
          kind: "approval",
          title,
          detail: target || (data.message ?? "The agent needs permission to continue."),
          createdAt: new Date().toISOString(),
          urgency: "high",
          messageId: messageID,
        },
        { notify: true, taskStatus: "needs_approval" },
      )
      return
    }

    case "permission.replied": {
      const permissionID = data.requestID ?? data.id
      if (permissionID) {
        removeNeed(approvalNeedId(permissionID))
        const reply = data.reply ?? data.decision
        const status: Approval["status"] =
          reply === "reject" || reply === "denied" ? "denied" : "allowed"
        useVulcanStore.setState((state) => {
          const messages: Record<string, Message[]> = {}
          for (const [taskId, list] of Object.entries(state.messages)) {
            messages[taskId] = list.map((message) => {
              const approval = message.approval
              if (!approval || approval.permissionId !== permissionID) return message
              return { ...message, approval: { ...approval, status } }
            })
          }
          return { messages }
        })
      }
      const current = useVulcanStore.getState().tasks.find((item) => item.id === sessionID)
      if (current?.status === "needs_approval") setTaskStatus(sessionID, "running")
      return
    }

    case "session.status": {
      const status = data.status?.type
      if (status === "busy" || status === "retry") setTaskStatus(sessionID, "running")
      if (status === "idle") {
        const current = useVulcanStore.getState().tasks.find((item) => item.id === sessionID)
        if (current?.status === "running") void finishRun(sessionID)
      }
      return
    }

    case "session.retry.scheduled": {
      setTaskStatus(sessionID, "running")
      return
    }

    case "session.execution.started": {
      for (const needId of [reviewNeedId(sessionID), failedNeedId(sessionID)]) {
        forgetDismissed(needId)
        notifiedNeedIds.delete(needId)
        removeNeed(needId)
      }
      setTaskStatus(sessionID, "running")
      void store.refreshInbox(sessionID)
      return
    }

    case "session.execution.succeeded": {
      void finishRun(sessionID)
      void store.refreshInbox(sessionID)
      return
    }

    case "session.execution.failed": {
      const errorMessage = scrubEngineBrand(
        String(data.error?.message ?? data.error?.type ?? "The run failed."),
      )
      useVulcanStore.setState((state) => ({
        tasks: state.tasks.map((item) =>
          item.id === sessionID
            ? { ...item, status: "failed" as const, updatedAt: new Date().toISOString() }
            : item,
        ),
        messages: {
          ...state.messages,
          [sessionID]: (state.messages[sessionID] ?? []).map((message) =>
            message.streaming ? { ...message, streaming: false } : message,
          ),
        },
        needs: state.needs.filter((need) => need.id !== reviewNeedId(sessionID)),
      }))
      upsertNeed(
        {
          id: failedNeedId(sessionID),
          taskId: sessionID,
          kind: "failed",
          title: "Run failed",
          detail: errorMessage,
          createdAt: new Date().toISOString(),
          urgency: "high",
        },
        { notify: true },
      )
      void store.refreshDiff(sessionID)
      void store.refreshInbox(sessionID)
      return
    }

    case "session.execution.interrupted": {
      useVulcanStore.setState((state) => ({
        tasks: state.tasks.map((item) =>
          item.id === sessionID ? { ...item, status: "paused" as const } : item,
        ),
        messages: {
          ...state.messages,
          [sessionID]: (state.messages[sessionID] ?? []).map((message) =>
            message.streaming ? { ...message, streaming: false } : message,
          ),
        },
      }))
      void store.refreshInbox(sessionID)
      return
    }

    case "session.idle": {
      const current = useVulcanStore.getState().tasks.find((item) => item.id === sessionID)
      if (current?.status === "running") void finishRun(sessionID)
      else void store.refreshDiff(sessionID)
      void store.refreshInbox(sessionID)
      return
    }

    case "session.model.selected":
      useVulcanStore.setState((state) => ({
        tasks: state.tasks.map((item) =>
          item.id === sessionID ? { ...item, model: data.model?.id ?? item.model } : item,
        ),
      }))
      return

    case "session.agent.selected":
      useVulcanStore.setState((state) => ({
        tasks: state.tasks.map((item) =>
          item.id === sessionID ? { ...item, agent: data.agent ?? item.agent } : item,
        ),
      }))
      return

    case "session.renamed": {
      const title = String(data.title ?? "").trim()
      if (!title) return
      useVulcanStore.setState((state) => ({
        tasks: state.tasks.map((item) =>
          item.id === sessionID ? { ...item, title, goal: title } : item,
        ),
      }))
      return
    }

    case "session.archived": {
      removeTaskLocally(sessionID)
      return
    }

    case "session.deleted": {
      useVulcanStore.setState((state) => {
        const tasks = state.tasks.filter((item) => item.id !== sessionID)
        const activeTaskId =
          state.activeTaskId === sessionID ? tasks[0]?.id ?? "" : state.activeTaskId
        return {
          tasks,
          activeTaskId,
          needs: state.needs.filter((need) => need.taskId !== sessionID),
          inboxes: Object.fromEntries(
            Object.entries(state.inboxes).filter(([key]) => key !== sessionID),
          ),
        }
      })
      return
    }

    case "session.moved": {
      const directory = data.location?.directory
      if (typeof directory !== "string" || !directory) return
      const workspaceId = `live:${directory}`
      useVulcanStore.setState((state) => {
        const hasWorkspace = state.workspaces.some((item) => item.id === workspaceId)
        return {
          workspaces: hasWorkspace
            ? state.workspaces
            : [
                ...state.workspaces,
                {
                  id: workspaceId,
                  name: baseName(directory),
                  path: directory,
                  branch: "",
                  dirty: false,
                },
              ],
          tasks: state.tasks.map((item) =>
            item.id === sessionID
              ? { ...item, directory, workspaceId, projectId: data.projectID ?? item.projectId }
              : item,
          ),
        }
      })
      return
    }

    default:
      if (
        typeof event.type === "string" &&
        event.type.startsWith("session.execution.")
      ) {
        void store.refreshInbox(sessionID)
      }
      return
  }
}

/* -------------------------------------------------------------------------- */
/* Store                                                                      */
/* -------------------------------------------------------------------------- */

export const useVulcanStore = create<VulcanState>((set, get) => ({
  view: "task",
  activeTaskId: "",
  workbenchOpen: true,
  workbenchTab: "launcher",
  sidebarOpen: true,
  terminalOpen: false,
  history: [],
  historyIndex: -1,
  commandOpen: false,
  model: "",
  modelProvider: "",
  models: [],
  agents: [],
  tasks: [],
  workspaces: [],
  pinnedTaskIds: [],
  needs: [],
  messages: {},
  plans: {},
  inboxes: {},
  diffs: {},
  terminals: {},
  engine: { connected: false, mode: "mock" },
  engineBusy: false,
  engineError: null,
  engineSessionId: null,
  workspacePath: "",
  accessMode: readAccessMode(),

  reviewComments: {},
  commits: {},
  reviewBusy: false,

  commands: [],
  skills: [],
  mcpServers: [],
  plugins: [],
  automations: [],
  projects: [],
  worktrees: [],
  engineStats: null,
  configShells: [],
  configState: {},
  projectId: null,
  settingsLoading: false,
  settingsBusy: false,
  settingsError: null,
  settingsMessage: null,
  actionStatus: null,
  actionError: null,

  setView: (view) => {
    set({ view })
    if (view === "settings" && liveClient) void get().refreshSettings()
  },

  hydrateTask: async (taskId) => {
    if (!liveClient) return
    const task = get().tasks.find((item) => item.id === taskId)
    if (!task?.sessionId) return
    if ((get().messages[taskId] ?? []).length === 0) {
      const loaded = await getMessages(liveClient, task.sessionId).catch(() => null)
      const messages = mapEngineMessages(loaded?.data ?? [])
      if (messages.length > 0) {
        set((state) => ({
          messages: { ...state.messages, [taskId]: messages },
        }))
      }
      const steps = extractPlanFromEngineMessages(loaded?.data ?? [])
      if (steps.length > 0) updatePlan(taskId, steps)
    }
    void get().loadReviewComments(taskId)
    void get().refreshDiff(taskId)
    void get().refreshInbox(taskId)
    // Surface any pending engine forms (questions) for this session.
    const forms = await listForms(liveClient, task.sessionId).catch(() => null)
    for (const form of forms ?? []) {
      if (!form?.id) continue
      const state = form.state?.status
      if (state && state !== "pending") continue
      const fields = mapFormFields(form.fields)
      upsertNeed(
        {
          id: formNeedId(form.id),
          taskId,
          kind: "question",
          title: form.title || "The agent has a question",
          detail:
            fields
              .slice(0, 2)
              .map((field) => field.title)
              .join(" · ") || "Answer the agent's question to continue.",
          createdAt: new Date().toISOString(),
          urgency: "high",
          formId: form.id,
          formFields: fields,
        },
        { notify: false, taskStatus: "needs_input" },
      )
    }
  },

  openTask: (taskId) => {
    set((state) => {
      const current = state.history[state.historyIndex]
      const history =
        current === taskId
          ? state.history
          : [...state.history.slice(0, state.historyIndex + 1), taskId]
      const task = state.tasks.find((item) => item.id === taskId)
      const model = task?.model && state.models.some((item) => item.id === task.model)
        ? task.model
        : state.model
      const modelProvider =
        state.models.find((item) => item.id === model)?.providerID ?? state.modelProvider
      return {
        view: "task",
        activeTaskId: taskId,
        history,
        historyIndex: current === taskId ? state.historyIndex : history.length - 1,
        model,
        modelProvider,
        tasks: state.tasks.map((taskItem) =>
          taskItem.id === taskId ? { ...taskItem, unread: 0 } : taskItem,
        ),
      }
    })
    void get().hydrateTask(taskId)
  },

  toggleWorkbench: () => set((state) => ({ workbenchOpen: !state.workbenchOpen })),
  setWorkbenchOpen: (open) => set({ workbenchOpen: open }),
  setWorkbenchTab: (tab) => {
    set({ workbenchTab: tab, workbenchOpen: true })
    const taskId = get().activeTaskId
    if (!taskId) return
    if (tab === "changes") {
      void get().refreshDiff(taskId)
      void get().loadReviewComments(taskId)
    }
  },
  setSidebarOpen: (open) => set({ sidebarOpen: open }),
  toggleSidebar: () => set((state) => ({ sidebarOpen: !state.sidebarOpen })),
  setTerminalOpen: (open) => set({ terminalOpen: open }),
  toggleTerminal: () => set((state) => ({ terminalOpen: !state.terminalOpen })),
  goBack: () =>
    set((state) => {
      if (state.historyIndex <= 0) return state
      const index = state.historyIndex - 1
      return { historyIndex: index, activeTaskId: state.history[index], view: "task" }
    }),
  goForward: () =>
    set((state) => {
      if (state.historyIndex >= state.history.length - 1) return state
      const index = state.historyIndex + 1
      return { historyIndex: index, activeTaskId: state.history[index], view: "task" }
    }),
  setCommandOpen: (open) => set({ commandOpen: open }),

  setModel: (model) => {
    const previous = get()
    const choice = previous.models.find((item) => item.id === model)
    if (!choice) return

    const remember = () => {
      try {
        window.localStorage.setItem("vulcan:model", choice.id)
      } catch {
        // Preference persistence is best-effort.
      }
    }

    const task = previous.tasks.find((item) => item.id === previous.activeTaskId)
    if (!liveClient || !task?.sessionId) {
      set({ model: choice.id, modelProvider: choice.providerID })
      remember()
      return
    }

    set({ model: choice.id, modelProvider: choice.providerID })
    void switchModel(liveClient, task.sessionId, {
      id: choice.id,
      providerID: choice.providerID,
    })
      .then(() => {
        remember()
        set((state) => ({
          tasks: state.tasks.map((item) =>
            item.id === task.id ? { ...item, model: choice.id } : item,
          ),
        }))
      })
      .catch((error: unknown) => {
        // The engine rejected the switch; don't keep claiming the new model.
        set({
          model: previous.model,
          modelProvider: previous.modelProvider,
          engineError: messageOf(error),
        })
      })
  },

  setEngine: (engine) => set({ engine }),

  setAccessMode: (mode) => {
    writeAccessMode(mode)
    set({ accessMode: mode })
  },

  clearActionStatus: () => set({ actionStatus: null, actionError: null }),

  openWorkspace: async () => {
    if (!inTauri()) {
      set({
        engineError:
          "Opening a project folder is only available in the desktop app. Run `npm run desktop`.",
      })
      return
    }
    if (get().engineBusy) return
    try {
      const { open } = await import("@tauri-apps/plugin-dialog")
      const selection = await open({
        directory: true,
        multiple: false,
        title: "Open workspace folder",
      })
      if (typeof selection !== "string" || selection.trim().length === 0) return
      if (selection === get().workspacePath) return
      await get().bootstrapEngine(selection)
    } catch (error) {
      set({ engineError: messageOf(error) })
    }
  },

  bootstrapEngine: async (directory) => {
    if (get().engineBusy) return
    // Drop the previous client/subscription before the engine is restarted in
    // another folder, otherwise stale events would land in the old task list.
    stopLiveSubscription()
    liveClient = null
    toolNames.clear()
    notifiedNeedIds.clear()
    set({ engineBusy: true, engineError: null })
    try {
      const connection = await startLocalEngine(directory)
      if (!connection) {
        set({
          engineBusy: false,
          engine: { connected: false, mode: "mock" },
          engineError:
            "This browser preview is not connected to an engine. Run `npm run desktop` to launch Vulcan.",
        })
        return
      }

      if (!(await probeEngine(connection))) {
        throw new Error(
          `The local engine is not reachable at ${connection.baseUrl}.`,
        )
      }

      const client = await createClient(connection)
      liveClient = client as LiveClient

      const dismissed = await listDismissedNeedIds().catch(() => [])
      dismissedNeedIds.clear()
      for (const needId of dismissed) dismissedNeedIds.add(needId)
      const pinnedTaskIds = await listPinnedTaskIds().catch(() => [])

      const info = await client.server.info().catch(() => null)
      const location = await client.location.get().catch(() => null)
      const engineDirectory = location?.directory ?? connection.workspace ?? directory ?? ""
      const workspacePath = connection.workspace?.trim() || engineDirectory

      const [sessionsResponse, agentsResponse] = await Promise.all([
        listSessions(client, engineDirectory).catch(() => null),
        listAgents(client, engineDirectory).catch(() => null),
      ])
      const models = await loadEngineModels(client, engineDirectory)

      const agents: AgentChoice[] = (agentsResponse?.data ?? [])
        .filter((agent: any) => agent.mode !== "subagent" && !agent.hidden)
        .map((agent: any) => ({
          id: agent.id,
          name: agent.name ?? agent.id,
          mode: agent.mode ?? "primary",
          description: agent.description,
        }))

      let sessions: any[] = (sessionsResponse?.data ?? []).filter(
        (session: any) => !session?.time?.archived,
      )
      if (sessions.length === 0) {
        const created: any = await createSession(client, engineDirectory, "New session")
        const session = created?.data ?? created
        if (session) sessions = [session]
      }
      if (sessions.length === 0) throw new Error("The engine did not return a session")

      const workspaceMap = new Map<string, Workspace>()
      for (const session of sessions) {
        const sessionDirectory = session.location?.directory ?? engineDirectory
        const workspaceID = `live:${sessionDirectory}`
        if (!workspaceMap.has(workspaceID)) {
          workspaceMap.set(workspaceID, {
            id: workspaceID,
            name: baseName(sessionDirectory) || "Vulcan workspace",
            path: sessionDirectory,
            branch: "",
            dirty: false,
            worktree: normalizePath(sessionDirectory) !== normalizePath(workspacePath),
          })
        }
      }

      // Real repository metadata for the header chip. Best-effort: a plain
      // folder (or a browser preview) simply has no branch.
      const git = await workspaceGitInfo(workspacePath)
      if (git?.isRepository) {
        const target = normalizePath(workspacePath)
        let matched = false
        for (const workspace of workspaceMap.values()) {
          if (normalizePath(workspace.path) !== target) continue
          workspace.branch = git.branch
          workspace.dirty = git.dirty
          matched = true
        }
        if (!matched) {
          const only = Array.from(workspaceMap.values())[0]
          if (only && workspaceMap.size === 1) {
            only.branch = git.branch
            only.dirty = git.dirty
          }
        }
      }

      const tasks = sessions.map((session: any) => {
        const sessionDirectory = session.location?.directory ?? engineDirectory
        const workspaceId = `live:${sessionDirectory}`
        const worktree = normalizePath(sessionDirectory) !== normalizePath(workspacePath)
        return mapSessionTask(session, workspaceId, sessionDirectory, worktree)
      })
      const active = tasks[0]
      const activeSession = sessions[0]
      const withFreeHint = (model: ModelChoice) =>
        /free/i.test(model.label) || /free/i.test(model.id)
      const storedModelId = (() => {
        try {
          return window.localStorage.getItem("vulcan:model")
        } catch {
          return null
        }
      })()
      const selectedModel =
        (storedModelId ? models.find((model) => model.id === storedModelId) : undefined) ??
        (activeSession.model?.id
          ? models.find((model) => model.id === activeSession.model.id)
          : undefined) ??
        models.find(withFreeHint) ??
        models[0]

      if (selectedModel && activeSession.model?.id !== selectedModel.id) {
        try {
          await switchModel(client, activeSession.id, {
            id: selectedModel.id,
            providerID: selectedModel.providerID,
          })
          activeSession.model = {
            id: selectedModel.id,
            providerID: selectedModel.providerID,
          }
          active.model = selectedModel.id
        } catch {
          // Keep whatever model the session actually has; never claim a switch
          // that the engine rejected.
          active.model = activeSession.model?.id ?? ""
        }
      }

      const loaded = await getMessages(client, active.id).catch(() => null)
      const messages = mapEngineMessages(loaded?.data ?? [])
      const plan = extractPlanFromEngineMessages(loaded?.data ?? [])
      if (messages.length === 0) {
        messages.push({
          id: id(),
          role: "system",
          content: `Private Vulcan engine · ${workspacePath}`,
          createdAt: new Date().toISOString(),
        })
      }

      set({
        workspaces: Array.from(workspaceMap.values()),
        tasks,
        pinnedTaskIds,
        messages: { [active.id]: messages },
        needs: [],
        plans: plan.length > 0 ? { [active.id]: plan } : {},
        inboxes: {},
        diffs: {},
        terminals: {},
        reviewComments: {},
        commits: {},
        engineSessionId: active.id,
        activeTaskId: active.id,
        view: "task",
        engineBusy: false,
        workspacePath,
        models: models.length > 0 ? models : get().models,
        agents,
        model: activeSession.model?.id ?? "",
        modelProvider:
          models.find((model) => model.id === activeSession.model?.id)?.providerID ?? "",
        engine: {
          connected: true,
          mode: "opencode",
          version: info?.version ?? connection.version,
          baseUrl: connection.baseUrl,
          password: connection.password,
          pid: connection.pid,
          workspace: workspacePath,
        },
        engineError: null,
      })

      stopLiveSubscription()
      liveAbort = new AbortController()
      void subscribe(client, handleEngineEvent, liveAbort.signal).catch((error: unknown) => {
        set({ engineError: messageOf(error) })
      })
      void get().hydrateTask(active.id)
      void get().refreshSettings()
      void primeNotifications()
    } catch (error) {
      liveClient = null
      set({
        engineBusy: false,
        engine: { connected: false, mode: "mock" },
        engineError: messageOf(error),
        tasks: [],
        workspaces: [],
        needs: [],
        messages: {},
        plans: {},
        inboxes: {},
        diffs: {},
        terminals: {},
        reviewComments: {},
        commits: {},
        commands: [],
        skills: [],
        mcpServers: [],
        plugins: [],
        automations: [],
        projects: [],
        worktrees: [],
        engineStats: null,
        projectId: null,
      })
    }
  },

  refreshDiff: async (taskId) => {
    if (!liveClient) return
    const task = get().tasks.find((item) => item.id === taskId)
    const directory = task?.directory?.trim() || get().workspacePath
    let data: any[] | null = null
    // The review surface and the commit box operate on the git working tree,
    // so prefer the workspace VCS diff (including untracked files). Sessions
    // outside a git repository fall back to the session diff.
    if (directory) {
      try {
        const response: any = await vcsDiff(liveClient, directory, "working")
        data = Array.isArray(response) ? response : (response?.data ?? [])
      } catch {
        data = null
      }
    }
    if (data === null) {
      try {
        const response: any = await sessionDiff(liveClient, taskId)
        data = Array.isArray(response) ? response : (response?.data ?? [])
      } catch {
        // A missing diff is normal before the agent changes files.
        data = []
      }
    }
    try {
      const files = parsePatchFiles(
        (Array.isArray(data) ? data : []).map((file: any) => ({
          file: file.file,
          patch: file.patch ?? "",
          additions: file.additions,
          deletions: file.deletions,
          status: file.status,
        })),
      )
      set((state) => ({ diffs: { ...state.diffs, [taskId]: files } }))
    } catch {
      // Ignore malformed patches rather than breaking the review panel.
    }
  },

  refreshGit: async () => {
    const state = get()
    const paths = new Set<string>()
    if (state.workspacePath) paths.add(state.workspacePath)
    for (const task of state.tasks) {
      if (task.directory?.trim()) paths.add(task.directory.trim())
    }
    for (const workspace of state.workspaces) {
      if (workspace.path?.trim()) paths.add(workspace.path.trim())
    }
    if (paths.size === 0) return
    const results = await Promise.all(
      Array.from(paths).map(async (path) => {
        const info = await workspaceGitInfo(path)
        return [normalizePath(path), info] as const
      }),
    )
    const infoByPath = new Map(
      results
        .filter((entry): entry is readonly [string, NonNullable<(typeof entry)[1]>] =>
          Boolean(entry[1]?.isRepository),
        )
        .map(([key, info]) => [key, info] as const),
    )
    if (infoByPath.size === 0) return
    set((current) => ({
      workspaces: current.workspaces.map((workspace) => {
        const info = infoByPath.get(normalizePath(workspace.path))
        return info ? { ...workspace, branch: info.branch, dirty: info.dirty } : workspace
      }),
    }))
  },

  sendMessage: (taskId, text, options) => {
    const trimmed = text.trim()
    if (!trimmed) return
    const task = get().tasks.find((item) => item.id === taskId)
    const sessionID = task?.sessionId
    const files = options?.files && options.files.length > 0 ? options.files : undefined
    const delivery = options?.delivery
    const attachments = files?.map(attachmentName)

    if (liveClient && sessionID) {
      const userMessage: Message = {
        id: id(),
        role: "user",
        content: trimmed,
        createdAt: new Date().toISOString(),
        ...(attachments && attachments.length > 0 ? { attachments } : {}),
      }
      set((state) => ({
        messages: {
          ...state.messages,
          [taskId]: [...(state.messages[taskId] ?? []), userMessage],
        },
        needs: state.needs.filter(
          (need) =>
            !(
              need.taskId === taskId &&
              (need.kind === "review" || need.kind === "failed")
            ),
        ),
        tasks: state.tasks.map((item) =>
          item.id === taskId
            ? { ...item, status: "running" as const, updatedAt: new Date().toISOString() }
            : item,
        ),
        actionError: null,
      }))

      // Engine slash commands (`/review`, `/init`, ...) go through the command
      // endpoint; anything else is a normal prompt. Attached files always go
      // through the prompt endpoint so the engine sees the attachments.
      const commandMatch = files
        ? null
        : /^\/([A-Za-z0-9_-]+)(?:\s+([\s\S]*))?$/.exec(trimmed)
      const command = commandMatch
        ? get().commands.find((item) => item.name === commandMatch[1])
        : undefined
      if (commandMatch && command) {
        void runEngineCommand(liveClient, sessionID, command.name, commandMatch[2] ?? "")
          .catch((error: unknown) => {
            appendSystem(taskId, `Engine error: ${messageOf(error)}`)
            setTaskStatus(taskId, "failed")
          })
          .finally(() => {
            void get().refreshInbox(taskId)
          })
        return
      }

      void sendPrompt(liveClient, sessionID, {
        text: trimmed,
        ...(files ? { files } : {}),
        ...(delivery ? { delivery } : {}),
      })
        .catch((error: unknown) => {
          appendSystem(taskId, `Engine error: ${messageOf(error)}`)
          setTaskStatus(taskId, "failed")
        })
        .finally(() => {
          void get().refreshInbox(taskId)
        })
      return
    }

    const userMessage: Message = {
      id: id(),
      role: "user",
      content: trimmed,
      createdAt: new Date().toISOString(),
      ...(attachments && attachments.length > 0 ? { attachments } : {}),
    }

    // No engine means no answer. Show the message and a concrete system notice
    // instead of faking an assistant reply.
    set((state) => ({
      messages: {
        ...state.messages,
        [taskId]: [
          ...(state.messages[taskId] ?? []),
          userMessage,
          {
            id: id(),
            role: "system",
            content:
              "The private engine is offline, so this message was not sent. Reconnect the engine and try again.",
            createdAt: new Date().toISOString(),
          },
        ],
      },
      tasks: state.tasks.map((item) =>
        item.id === taskId ? { ...item, status: "failed" as const } : item,
      ),
      engineError: get().engineError ?? "The private engine is offline.",
    }))
  },

  refreshInbox: async (taskId) => {
    if (!liveClient) return
    const task = get().tasks.find((item) => item.id === taskId)
    if (!task?.sessionId) return
    try {
      const items = await listInbox(liveClient, task.sessionId)
      set((state) => ({
        inboxes: { ...state.inboxes, [taskId]: Array.isArray(items) ? items : [] },
      }))
    } catch {
      // Inbox refresh is best-effort; run events may race with a closing session.
    }
  },

  cancelInboxItem: async (taskId, inboxID) => {
    const task = get().tasks.find((item) => item.id === taskId)
    if (!liveClient || !task?.sessionId) {
      set({ actionError: "The engine is not connected." })
      return
    }
    try {
      await cancelEngineInboxItem(liveClient, task.sessionId, inboxID)
      set((state) => ({
        inboxes: {
          ...state.inboxes,
          [taskId]: (state.inboxes[taskId] ?? []).filter((item) => item.id !== inboxID),
        },
        actionError: null,
      }))
      void get().refreshInbox(taskId)
    } catch (error) {
      set({ actionError: messageOf(error) })
    }
  },

  setInboxDelivery: async (taskId, inboxID, delivery) => {
    const task = get().tasks.find((item) => item.id === taskId)
    if (!liveClient || !task?.sessionId) {
      set({ actionError: "The engine is not connected." })
      return
    }
    try {
      await updateEngineInboxItem(liveClient, task.sessionId, inboxID, delivery)
      set((state) => ({
        inboxes: {
          ...state.inboxes,
          [taskId]: (state.inboxes[taskId] ?? []).map((item) =>
            item.id === inboxID ? { ...item, delivery } : item,
          ),
        },
        actionError: null,
      }))
      void get().refreshInbox(taskId)
    } catch (error) {
      set({ actionError: messageOf(error) })
    }
  },

  stopTask: (taskId) => {
    const task = get().tasks.find((item) => item.id === taskId)
    if (liveClient && task?.sessionId) {
      void interrupt(liveClient, task.sessionId).catch(() => undefined)
    }
    set((state) => ({
      tasks: state.tasks.map((item) =>
        item.id === taskId ? { ...item, status: "paused" as const } : item,
      ),
      messages: {
        ...state.messages,
        [taskId]: (state.messages[taskId] ?? []).map((message) =>
          message.streaming ? { ...message, streaming: false } : message,
        ),
      },
    }))
  },

  retryTask: (taskId) => {
    const state = get()
    const task = state.tasks.find((item) => item.id === taskId)
    if (!liveClient || !task?.sessionId) {
      set({ actionError: "The engine is not connected." })
      return
    }
    const lastUser = [...(state.messages[taskId] ?? [])]
      .reverse()
      .find((message) => message.role === "user" && message.content.trim())
    if (!lastUser) {
      set({ actionError: "There is no request to retry yet." })
      return
    }
    set((current) => ({
      needs: current.needs.filter(
        (need) => !(need.taskId === taskId && need.kind === "failed"),
      ),
      tasks: current.tasks.map((item) =>
        item.id === taskId ? { ...item, status: "running" as const } : item,
      ),
      actionError: null,
    }))
    void promptSession(liveClient, task.sessionId, lastUser.content).catch((error: unknown) => {
      appendSystem(taskId, `Engine error: ${messageOf(error)}`)
      setTaskStatus(taskId, "failed")
      set({ actionError: messageOf(error) })
    })
  },

  setAgent: async (agentId) => {
    const state = get()
    const task = state.tasks.find((item) => item.id === state.activeTaskId)
    if (!liveClient || !task?.sessionId) return
    try {
      await switchAgent(liveClient, task.sessionId, agentId)
      set((current) => ({
        tasks: current.tasks.map((item) =>
          item.id === task.id ? { ...item, agent: agentId } : item,
        ),
        actionError: null,
      }))
    } catch (error) {
      set({ actionError: messageOf(error) })
    }
  },

  renameTask: async (taskId, title) => {
    const trimmed = title.trim()
    if (!trimmed) {
      set({ actionError: "A task title cannot be empty." })
      return
    }
    const task = get().tasks.find((item) => item.id === taskId)
    if (!task) return
    if (liveClient && task.sessionId) {
      try {
        await updateSession(liveClient, task.sessionId, { title: trimmed })
      } catch (error) {
        set({ actionError: messageOf(error) })
        return
      }
    }
    set((state) => ({
      tasks: state.tasks.map((item) =>
        item.id === taskId ? { ...item, title: trimmed, goal: trimmed } : item,
      ),
      actionError: null,
    }))
  },

  forkTask: async (taskId) => {
    const state = get()
    const task = state.tasks.find((item) => item.id === taskId)
    if (!liveClient || !task?.sessionId) {
      set({ actionError: "The engine is not connected." })
      return
    }
    try {
      const session = await forkSession(liveClient, task.sessionId)
      const directory = session.location?.directory ?? task.directory ?? state.workspacePath
      const workspaceId = `live:${directory}`
      const forked = mapSessionTask(
        { ...session, title: session.title || `${task.title} (fork)` },
        workspaceId,
        directory,
        normalizePath(directory) !== normalizePath(state.workspacePath),
      )
      set((current) => ({
        tasks: [forked, ...current.tasks],
        workspaces: current.workspaces.some((item) => item.id === workspaceId)
          ? current.workspaces
          : [
              ...current.workspaces,
              {
                id: workspaceId,
                name: baseName(directory),
                path: directory,
                branch: "",
                dirty: false,
              },
            ],
        plans: { ...current.plans, [forked.id]: [] },
        diffs: { ...current.diffs, [forked.id]: [] },
        terminals: { ...current.terminals, [forked.id]: [] },
        actionError: null,
      }))
      get().openTask(forked.id)
    } catch (error) {
      set({ actionError: messageOf(error) })
    }
  },

  archiveTask: async (taskId) => {
    const state = get()
    const task = state.tasks.find((item) => item.id === taskId)
    if (!task) return
    if (liveClient && task.sessionId) {
      try {
        await updateSession(liveClient, task.sessionId, { archived: true })
      } catch (error) {
        set({ actionError: messageOf(error) })
        return
      }
    }
    removeTaskLocally(taskId)
  },

  togglePinnedTask: async (taskId) => {
    const state = get()
    if (!state.tasks.some((item) => item.id === taskId)) return
    const isPinned = state.pinnedTaskIds.includes(taskId)
    const pinnedTaskIds = isPinned
      ? state.pinnedTaskIds.filter((id) => id !== taskId)
      : [...state.pinnedTaskIds, taskId]
    set({ pinnedTaskIds })
    await setTaskPinned(taskId, !isPinned).catch(() => undefined)
  },

  deleteTask: async (taskId) => {
    const state = get()
    const task = state.tasks.find((item) => item.id === taskId)
    if (!task) return
    if (liveClient && task.sessionId) {
      try {
        await deleteSession(liveClient, task.sessionId)
      } catch (error) {
        set({ actionError: messageOf(error) })
        return
      }
    }
    removeTaskLocally(taskId)
  },

  compactTask: async (taskId) => {
    const state = get()
    const task = state.tasks.find((item) => item.id === taskId)
    if (!liveClient || !task?.sessionId) {
      set({ actionError: "The engine is not connected." })
      return
    }
    try {
      await compactSession(liveClient, task.sessionId)
      appendSystem(taskId, "Context compaction requested.")
      set({ actionError: null })
    } catch (error) {
      set({ actionError: messageOf(error) })
    }
  },

  runCommand: async (taskId, name, text) => {
    const state = get()
    const task = state.tasks.find((item) => item.id === taskId)
    if (!liveClient || !task?.sessionId) {
      set({ actionError: "The engine is not connected." })
      return
    }
    const trimmed = text.trim()
    const display = trimmed ? `/${name} ${trimmed}` : `/${name}`
    set((current) => ({
      messages: {
        ...current.messages,
        [taskId]: [
          ...(current.messages[taskId] ?? []),
          {
            id: id(),
            role: "user",
            content: display,
            createdAt: new Date().toISOString(),
          },
        ],
      },
      tasks: current.tasks.map((item) =>
        item.id === taskId ? { ...item, status: "running" as const } : item,
      ),
      actionError: null,
    }))
    try {
      await runEngineCommand(liveClient, task.sessionId, name, trimmed)
    } catch (error) {
      appendSystem(taskId, `Engine error: ${messageOf(error)}`)
      setTaskStatus(taskId, "failed")
      set({ actionError: messageOf(error) })
    } finally {
      void get().refreshInbox(taskId)
    }
  },

  approveApproval: (taskId, approvalId, mode = "once") => {
    const task = get().tasks.find((item) => item.id === taskId)
    const approval = (get().messages[taskId] ?? [])
      .map((message) => message.approval)
      .find((item) => item?.id === approvalId)
    if (liveClient && approval?.permissionId && task?.sessionId) {
      void replyPermission(liveClient, task.sessionId, approval.permissionId, mode).catch(
        (error: unknown) => {
          set({ engineError: messageOf(error) })
        },
      )
    }

    set((state) => ({
      messages: updateApproval(state.messages, taskId, approvalId, "allowed"),
      needs: state.needs.filter(
        (need) => !(need.taskId === taskId && need.kind === "approval"),
      ),
      tasks: state.tasks.map((item) =>
        item.id === taskId ? { ...item, status: "running" as const } : item,
      ),
      plans: state.plans[taskId]
        ? {
            ...state.plans,
            [taskId]: state.plans[taskId].map((step) =>
              step.status === "running" ? { ...step, status: "done" as const } : step,
            ),
          }
        : state.plans,
    }))
  },

  denyApproval: (taskId, approvalId) => {
    const task = get().tasks.find((item) => item.id === taskId)
    const approval = (get().messages[taskId] ?? [])
      .map((message) => message.approval)
      .find((item) => item?.id === approvalId)
    if (liveClient && approval?.permissionId && task?.sessionId) {
      void replyPermission(liveClient, task.sessionId, approval.permissionId, "reject").catch(
        (error: unknown) => {
          set({ engineError: messageOf(error) })
        },
      )
    }

    set((state) => ({
      messages: updateApproval(state.messages, taskId, approvalId, "denied"),
      needs: state.needs.filter(
        (need) => !(need.taskId === taskId && need.kind === "approval"),
      ),
      tasks: state.tasks.map((item) =>
        item.id === taskId ? { ...item, status: "paused" as const } : item,
      ),
    }))
  },

  replyForm: async (needId, answer) => {
    const state = get()
    const need = state.needs.find((item) => item.id === needId)
    if (!need) return
    const task = state.tasks.find((item) => item.id === need.taskId)
    const sessionID = task?.sessionId ?? need.taskId
    if (!liveClient || !need.formId) {
      set({ actionError: "The engine is not connected." })
      return
    }
    try {
      await replyEngineForm(liveClient, sessionID, need.formId, answer)
      removeNeed(needId)
      if (task?.status === "needs_input") setTaskStatus(task.id, "running")
      set({ actionError: null, actionStatus: "Answer sent to the agent." })
    } catch (error) {
      set({ actionError: messageOf(error) })
    }
  },

  cancelForm: async (needId, message) => {
    const state = get()
    const need = state.needs.find((item) => item.id === needId)
    if (!need) return
    const task = state.tasks.find((item) => item.id === need.taskId)
    const sessionID = task?.sessionId ?? need.taskId
    if (!liveClient || !need.formId) {
      removeNeed(needId)
      return
    }
    try {
      await cancelEngineForm(liveClient, sessionID, need.formId, message)
      removeNeed(needId)
      if (task?.status === "needs_input") setTaskStatus(task.id, "running")
      set({ actionError: null })
    } catch (error) {
      set({ actionError: messageOf(error) })
    }
  },

  resolveNeed: (needId) => {
    const need = get().needs.find((item) => item.id === needId)
    if (!need) return
    notifiedNeedIds.delete(needId)
    set((state) => ({
      needs: state.needs.filter((item) => item.id !== needId),
      tasks: state.tasks.map((task) => {
        if (task.id !== need.taskId) return task
        if (need.kind === "review") return { ...task, status: "done" as const, progress: 1 }
        if (need.kind === "failed" || need.kind === "approval") {
          return { ...task, status: "running" as const }
        }
        return task
      }),
    }))
  },

  dismissNeed: (needId) => {
    const need = get().needs.find((item) => item.id === needId)
    if (!need) return
    dismissedNeedIds.add(needId)
    notifiedNeedIds.delete(needId)
    void persistDismissedNeed(need).catch(() => undefined)
    set((state) => ({ needs: state.needs.filter((item) => item.id !== needId) }))
  },

  acceptReview: (taskId) => {
    get().resolveNeed(reviewNeedId(taskId))
    set((state) => ({
      tasks: state.tasks.map((task) =>
        task.id === taskId ? { ...task, status: "done" as const, progress: 1 } : task,
      ),
    }))
  },

  /* ---------------------------------------------------------------------- */
  /* Review / git                                                           */
  /* ---------------------------------------------------------------------- */

  commitChanges: async (taskId, message, files) => {
    const state = get()
    const task = state.tasks.find((item) => item.id === taskId)
    const cwd = task?.directory?.trim() || state.workspacePath
    if (!cwd) {
      set({ actionError: "No workspace folder is open." })
      return
    }
    set({ reviewBusy: true, actionError: null, actionStatus: null })
    try {
      const result = await gitCommit(cwd, message, files)
      set((current) => ({
        commits: {
          ...current.commits,
          [taskId]: [result, ...(current.commits[taskId] ?? [])],
        },
        actionStatus: `Committed ${result.hash}: ${result.message}`,
        reviewBusy: false,
      }))
      if (!files || files.length === 0) get().resolveNeed(reviewNeedId(taskId))
      await get().refreshDiff(taskId)
      await get().refreshGit()
    } catch (error) {
      set({ reviewBusy: false, actionError: messageOf(error) })
    }
  },

  revertFile: async (taskId, file) => {
    const state = get()
    const task = state.tasks.find((item) => item.id === taskId)
    const cwd = task?.directory?.trim() || state.workspacePath
    if (!cwd) {
      set({ actionError: "No workspace folder is open." })
      return
    }
    set({ reviewBusy: true, actionError: null, actionStatus: null })
    try {
      await gitRevertFile(cwd, file)
      set({ reviewBusy: false, actionStatus: `Reverted ${file}` })
      await get().refreshDiff(taskId)
      await get().refreshGit()
    } catch (error) {
      set({ reviewBusy: false, actionError: messageOf(error) })
    }
  },

  stageFile: async (taskId, file) => {
    const state = get()
    const task = state.tasks.find((item) => item.id === taskId)
    const cwd = task?.directory?.trim() || state.workspacePath
    if (!cwd) return
    try {
      await gitStageFile(cwd, file)
      await get().refreshGit()
      set({ actionError: null })
    } catch (error) {
      set({ actionError: messageOf(error) })
    }
  },

  unstageFile: async (taskId, file) => {
    const state = get()
    const task = state.tasks.find((item) => item.id === taskId)
    const cwd = task?.directory?.trim() || state.workspacePath
    if (!cwd) return
    try {
      await gitUnstageFile(cwd, file)
      await get().refreshGit()
      set({ actionError: null })
    } catch (error) {
      set({ actionError: messageOf(error) })
    }
  },

  loadReviewComments: async (taskId) => {
    const comments = await listReviewComments(taskId).catch(() => [])
    set((state) => ({
      reviewComments: { ...state.reviewComments, [taskId]: comments },
    }))
  },

  addReviewComment: async (taskId, path, body, line) => {
    const trimmed = body.trim()
    if (!trimmed) return
    const comment: ReviewComment = {
      id: id(),
      taskId,
      path,
      body: trimmed,
      createdAt: new Date().toISOString(),
      ...(typeof line === "number" ? { line } : {}),
    }
    await saveReviewComment(comment).catch(() => undefined)
    set((state) => ({
      reviewComments: {
        ...state.reviewComments,
        [taskId]: [...(state.reviewComments[taskId] ?? []), comment],
      },
      actionError: null,
    }))
  },

  removeReviewComment: async (taskId, commentId) => {
    await deletePersistedReviewComment(commentId).catch(() => undefined)
    set((state) => ({
      reviewComments: {
        ...state.reviewComments,
        [taskId]: (state.reviewComments[taskId] ?? []).filter(
          (comment) => comment.id !== commentId,
        ),
      },
    }))
  },

  sendReviewComments: async (taskId, summary) => {
    const comments = get().reviewComments[taskId] ?? []
    const note = summary?.trim() ?? ""
    if (comments.length === 0 && !note) {
      set({ actionError: "Add a comment or a summary before sending feedback." })
      return
    }
    const lines = comments.map((comment) => {
      const location = comment.line ? `${comment.path}:${comment.line}` : comment.path
      return `- \`${location}\` — ${comment.body}`
    })
    const parts = ["Review feedback on the current changes:"]
    if (lines.length > 0) parts.push("", ...lines)
    if (note) parts.push("", note)
    parts.push("", "Please address these comments and update the changes.")
    const text = parts.join("\n")

    for (const comment of comments) {
      await deletePersistedReviewComment(comment.id).catch(() => undefined)
    }
    set((state) => ({
      reviewComments: { ...state.reviewComments, [taskId]: [] },
    }))
    get().sendMessage(taskId, text)
  },

  saveFile: async (taskId, path, content) => {
    const state = get()
    const task = state.tasks.find((item) => item.id === taskId)
    const cwd = task?.directory?.trim() || state.workspacePath
    if (!liveClient || !cwd) {
      set({ actionError: "The engine is not connected." })
      return false
    }
    try {
      await writeWorkspaceFile(liveClient, cwd, path, content)
      set({ actionError: null, actionStatus: `Saved ${path}` })
      void get().refreshDiff(taskId)
      void get().refreshGit()
      return true
    } catch (error) {
      set({ actionError: messageOf(error) })
      return false
    }
  },

  /* ---------------------------------------------------------------------- */
  /* Engine settings surfaces                                               */
  /* ---------------------------------------------------------------------- */

  refreshSettings: async () => {
    if (!liveClient) return
    const state = get()
    const directory =
      state.workspacePath ||
      (await liveClient.location.get().catch(() => null))?.directory ||
      ""
    set({ settingsLoading: true, settingsError: null })
    try {
      const [
        commandsR,
        skillsR,
        mcpR,
        pluginsR,
        projectsR,
        automationsR,
        configR,
        shellsR,
      ] = await Promise.allSettled([
        listCommands(liveClient, directory),
        listSkills(liveClient, directory),
        listMcp(liveClient, directory),
        listPlugins(liveClient, directory),
        listProjects(liveClient, directory),
        listAutomations(liveClient, directory),
        getConfig(liveClient, directory),
        listShells(liveClient),
      ])

      const commands: EngineCommand[] = (commandsR.status === "fulfilled" ? commandsR.value : []).map(
        (raw: any) => ({
          name: String(raw?.name ?? ""),
          description: String(raw?.description ?? ""),
        }),
      ).filter((command: EngineCommand) => command.name)

      const skills: EngineSkill[] = (skillsR.status === "fulfilled" ? skillsR.value : [])
        .map((raw: any) => ({
          id: String(raw?.id ?? raw?.name ?? ""),
          name: String(raw?.name ?? raw?.id ?? ""),
          description:
            typeof raw?.description === "string"
              ? scrubEngineBrand(raw.description)
              : undefined,
          path: String(raw?.path ?? ""),
          autoinvoke: Boolean(raw?.autoinvoke),
          content:
            typeof raw?.content === "string" ? scrubEngineBrand(raw.content) : undefined,
        }))
        .filter((skill: EngineSkill) => !isBundledEngineSkill(skill))

      const mcpServers: McpServerInfo[] = (mcpR.status === "fulfilled" ? mcpR.value : []).map(
        mapMcpServer,
      )
      const plugins: PluginItem[] = (pluginsR.status === "fulfilled" ? pluginsR.value : []).map(
        mapPlugin,
      )
      const rawProjects = projectsR.status === "fulfilled" ? projectsR.value : []
      const projects: ProjectItem[] = rawProjects.map((raw: any) => ({
        id: String(raw?.id ?? ""),
        canonical: String(raw?.canonical ?? ""),
        name: typeof raw?.name === "string" ? raw.name : undefined,
        vcs: typeof raw?.vcs === "string" ? raw.vcs : undefined,
        sandboxCount: Array.isArray(raw?.sandboxes) ? raw.sandboxes.length : 0,
      }))
      const automations: AutomationItem[] = (
        automationsR.status === "fulfilled" ? automationsR.value : []
      ).map(mapAutomation)

      const target = normalizePath(directory)
      const matchedProject =
        projects.find((project) => normalizePath(project.canonical) === target) ??
        projects[0] ??
        null
      const projectId = matchedProject?.id ?? state.projectId ?? null

      const configEntries = configR.status === "fulfilled" ? configR.value : []
      let shell: string | undefined
      for (const entry of configEntries) {
        const info = (entry as any)?.info
        if (info && typeof info.shell === "string" && info.shell.trim()) {
          shell = info.shell
        }
      }
      const configShells: string[] = (shellsR.status === "fulfilled" ? shellsR.value : [])
        .map((raw: any) =>
          typeof raw === "string" ? raw : String(raw?.path ?? raw?.name ?? ""),
        )
        .filter(Boolean)

      let worktrees: WorktreeItem[] = state.worktrees
      if (projectId) {
        const rawWorktrees = await listWorktrees(liveClient, projectId).catch(() => null)
        if (Array.isArray(rawWorktrees)) {
          const mainPath = matchedProject?.canonical ?? directory
          worktrees = await Promise.all(
            rawWorktrees.map(async (raw: any) => {
              const dir = String(raw?.directory ?? "")
              const git = dir ? await workspaceGitInfo(dir) : null
              return {
                directory: dir,
                name: baseName(dir),
                isMain: normalizePath(dir) === normalizePath(mainPath),
                strategy: typeof raw?.strategy === "string" ? raw.strategy : undefined,
                branch: git?.branch,
                dirty: git?.dirty,
              }
            }),
          )
        }
      }

      const rawStats = await sessionStats(liveClient, {
        project: projectId ?? undefined,
      }).catch(() => null)
      const engineStats = mapStats(rawStats)

      set({
        commands,
        skills,
        mcpServers,
        plugins,
        automations,
        projects,
        projectId,
        worktrees,
        configShells,
        configState: shell ? { shell } : {},
        engineStats: engineStats ?? state.engineStats,
        settingsLoading: false,
        settingsError: null,
      })
    } catch (error) {
      set({ settingsLoading: false, settingsError: messageOf(error) })
    }
  },

  clearSettingsStatus: () => set({ settingsError: null, settingsMessage: null }),

  refreshStats: async (range) => {
    if (!liveClient) return
    const projectId = get().projectId
    try {
      const raw = await sessionStats(liveClient, {
        project: projectId ?? undefined,
        ...(range ?? {}),
      })
      const stats = mapStats(raw)
      if (stats) set({ engineStats: stats })
    } catch (error) {
      set({ settingsError: messageOf(error) })
    }
  },

  refreshWorktrees: async () => {
    if (!liveClient) return
    const state = get()
    const projectId = state.projectId
    if (!projectId) return
    try {
      const rawWorktrees = await listWorktrees(liveClient, projectId)
      const project = state.projects.find((item) => item.id === projectId)
      const mainPath = project?.canonical ?? state.workspacePath
      const worktrees = await Promise.all(
        rawWorktrees.map(async (raw: any) => {
          const dir = String(raw?.directory ?? "")
          const git = dir ? await workspaceGitInfo(dir) : null
          return {
            directory: dir,
            name: baseName(dir),
            isMain: normalizePath(dir) === normalizePath(mainPath),
            strategy: typeof raw?.strategy === "string" ? raw.strategy : undefined,
            branch: git?.branch,
            dirty: git?.dirty,
          }
        }),
      )
      set({ worktrees })
    } catch {
      // Worktree listing is optional for plain folders.
    }
  },

  syncSessionsFromEngine: async () => {
    if (!liveClient) return
    const state = get()
    const directory = state.workspacePath
    try {
      const response = await listSessions(liveClient, directory)
      const sessions = (response?.data ?? []).filter(
        (session: any) => !session?.time?.archived,
      )
      if (sessions.length === 0) return
      const existing = new Set(state.tasks.map((task) => task.sessionId ?? task.id))
      const workspaces = [...state.workspaces]
      const newTasks: Task[] = []
      for (const session of sessions) {
        if (existing.has(session.id)) continue
        const sessionDirectory = session.location?.directory ?? directory
        const workspaceId = `live:${sessionDirectory}`
        if (!workspaces.some((workspace) => workspace.id === workspaceId)) {
          workspaces.push({
            id: workspaceId,
            name: baseName(sessionDirectory) || "Vulcan workspace",
            path: sessionDirectory,
            branch: "",
            dirty: false,
            worktree: normalizePath(sessionDirectory) !== normalizePath(state.workspacePath),
          })
        }
        newTasks.push(
          mapSessionTask(
            session,
            workspaceId,
            sessionDirectory,
            normalizePath(sessionDirectory) !== normalizePath(state.workspacePath),
          ),
        )
      }
      if (newTasks.length === 0) return
      set({ tasks: [...newTasks, ...state.tasks], workspaces, actionError: null })
    } catch (error) {
      set({ actionError: messageOf(error) })
    }
  },

  setEngineShell: async (shell) => {
    if (!liveClient) return
    set({ settingsBusy: true, settingsError: null, settingsMessage: null })
    try {
      await updateConfig(liveClient, { shell: shell || null })
      set((state) => ({
        configState: { ...state.configState, shell },
        settingsBusy: false,
        settingsMessage: `Shell set to ${shell}`,
      }))
      void get().refreshSettings()
    } catch (error) {
      set({ settingsBusy: false, settingsError: messageOf(error) })
    }
  },

  addMcpServer: async (input) => {
    if (!liveClient) return
    const name = input.name.trim()
    const directory = get().workspacePath
    if (!name) {
      set({ settingsError: "Give the MCP server a name." })
      return
    }
    let config: Record<string, unknown>
    if (input.type === "local") {
      const command = (input.command ?? "").trim().split(/\s+/).filter(Boolean)
      if (command.length === 0) {
        set({ settingsError: "Enter the command to start the local MCP server." })
        return
      }
      config = { type: "local", command, disabled: false }
    } else {
      const url = (input.url ?? "").trim()
      if (!url) {
        set({ settingsError: "Enter the remote MCP server URL." })
        return
      }
      config = { type: "remote", url, disabled: false }
    }
    set({ settingsBusy: true, settingsError: null, settingsMessage: null })
    try {
      await addMcp(liveClient, directory, name, config)
      set({ settingsBusy: false, settingsMessage: `Added MCP server ${name}` })
      await get().refreshSettings()
    } catch (error) {
      set({ settingsBusy: false, settingsError: messageOf(error) })
    }
  },

  removeMcpServer: async (name) => {
    if (!liveClient) return
    set({ settingsBusy: true, settingsError: null, settingsMessage: null })
    try {
      await removeMcp(liveClient, get().workspacePath, name)
      set({ settingsBusy: false, settingsMessage: `Removed MCP server ${name}` })
      await get().refreshSettings()
    } catch (error) {
      set({ settingsBusy: false, settingsError: messageOf(error) })
    }
  },

  connectMcpServer: async (name) => {
    if (!liveClient) return
    set({ settingsBusy: true, settingsError: null, settingsMessage: null })
    try {
      await connectMcp(liveClient, get().workspacePath, name)
      set({ settingsBusy: false, settingsMessage: `Connecting ${name}…` })
      await get().refreshSettings()
    } catch (error) {
      set({ settingsBusy: false, settingsError: messageOf(error) })
    }
  },

  disconnectMcpServer: async (name) => {
    if (!liveClient) return
    set({ settingsBusy: true, settingsError: null, settingsMessage: null })
    try {
      await disconnectMcp(liveClient, get().workspacePath, name)
      set({ settingsBusy: false, settingsMessage: `Disconnected ${name}` })
      await get().refreshSettings()
    } catch (error) {
      set({ settingsBusy: false, settingsError: messageOf(error) })
    }
  },

  checkPluginUpdates: async () => {
    if (!liveClient) return
    set({ settingsBusy: true, settingsError: null, settingsMessage: null })
    try {
      await checkPlugins(liveClient, get().workspacePath)
      set({ settingsBusy: false, settingsMessage: "Checked plugins for updates." })
      await get().refreshSettings()
    } catch (error) {
      set({ settingsBusy: false, settingsError: messageOf(error) })
    }
  },

  updatePlugin: async (pluginId) => {
    if (!liveClient) return
    set({ settingsBusy: true, settingsError: null, settingsMessage: null })
    try {
      await updateEnginePlugin(liveClient, get().workspacePath, pluginId)
      set({ settingsBusy: false, settingsMessage: `Updated ${pluginId}` })
      await get().refreshSettings()
    } catch (error) {
      set({ settingsBusy: false, settingsError: messageOf(error) })
    }
  },

  createAutomation: async (input) => {
    if (!liveClient) return
    const state = get()
    const name = input.name.trim()
    if (!name) {
      set({ settingsError: "Give the automation a name." })
      return
    }
    const sessionID =
      input.sessionID ??
      state.tasks.find((task) => task.id === state.activeTaskId)?.sessionId ??
      state.tasks[0]?.sessionId
    if (!sessionID) {
      set({ settingsError: "Open or create a task before adding an automation." })
      return
    }
    const action =
      input.action.type === "prompt"
        ? { type: "prompt", prompt: input.action.prompt, to: { session: sessionID } }
        : { type: "shell", command: input.action.command }
    set({ settingsBusy: true, settingsError: null, settingsMessage: null })
    try {
      await createEngineAutomation(liveClient, state.workspacePath, {
        name,
        sessionID,
        trigger: input.schedule,
        action,
      })
      set({ settingsBusy: false, settingsMessage: `Created automation ${name}` })
      await get().refreshSettings()
    } catch (error) {
      set({ settingsBusy: false, settingsError: messageOf(error) })
    }
  },

  pauseAutomation: async (automationID) => {
    if (!liveClient) return
    try {
      await pauseAutomation(liveClient, automationID)
      await get().refreshSettings()
    } catch (error) {
      set({ settingsError: messageOf(error) })
    }
  },

  resumeAutomation: async (automationID) => {
    if (!liveClient) return
    try {
      await resumeAutomation(liveClient, automationID)
      await get().refreshSettings()
    } catch (error) {
      set({ settingsError: messageOf(error) })
    }
  },

  runAutomation: async (automationID) => {
    if (!liveClient) return
    try {
      await runAutomation(liveClient, automationID)
      set({ settingsMessage: "Automation started." })
      await get().refreshSettings()
    } catch (error) {
      set({ settingsError: messageOf(error) })
    }
  },

  deleteAutomation: async (automationID) => {
    if (!liveClient) return
    try {
      await deleteEngineAutomation(liveClient, automationID)
      set({ settingsMessage: "Automation deleted." })
      await get().refreshSettings()
    } catch (error) {
      set({ settingsError: messageOf(error) })
    }
  },

  createWorktreeTask: async (input) => {
    if (!liveClient) {
      set({ actionError: "The engine is not connected." })
      return
    }
    const state = get()
    const projectId = state.projectId ?? state.projects[0]?.id
    if (!projectId) {
      set({ actionError: "The workspace is not a git repository the engine can branch." })
      return
    }
    set({ actionError: null, actionStatus: null })
    try {
      const created = await createWorktree(liveClient, projectId, {
        name: input.name?.trim() || undefined,
        // The engine treats this as the base ref to branch the worktree from;
        // omit it to start at the main worktree's current HEAD.
        from: input.branch?.trim() || undefined,
      })
      const directory = created.directory
      const git = await workspaceGitInfo(directory)
      const workspaceId = `live:${directory}`
      const workspace: Workspace = {
        id: workspaceId,
        name: baseName(directory),
        path: directory,
        branch: git?.branch ?? "",
        dirty: git?.dirty ?? false,
        worktree: true,
      }
      const title = input.title?.trim() || `Worktree ${workspace.name}`
      const session = await createSession(liveClient, directory, title)
      if (state.model) {
        await switchModel(liveClient, session.id, {
          id: state.model,
          providerID: state.modelProvider,
        }).catch(() => undefined)
      }
      const task = mapSessionTask(
        { ...session, title: session.title || title, model: { id: state.model } },
        workspaceId,
        directory,
        true,
      )
      set((current) => ({
        workspaces: current.workspaces.some((item) => item.id === workspaceId)
          ? current.workspaces
          : [...current.workspaces, workspace],
        tasks: [task, ...current.tasks],
        messages: {
          ...current.messages,
          [task.id]: [
            {
              id: id(),
              role: "system",
              content: `Worktree session · ${directory}`,
              createdAt: new Date().toISOString(),
            },
          ],
        },
        plans: { ...current.plans, [task.id]: [] },
        diffs: { ...current.diffs, [task.id]: [] },
        terminals: { ...current.terminals, [task.id]: [] },
        actionStatus: `Created worktree ${workspace.name}`,
      }))
      get().openTask(task.id)
      void get().refreshWorktrees()
    } catch (error) {
      set({ actionError: messageOf(error) })
    }
  },

  removeWorktree: async (directory) => {
    if (!liveClient) return
    const state = get()
    const projectId = state.projectId
    if (!projectId) return
    set({ actionError: null, actionStatus: null })
    try {
      await removeEngineWorktree(liveClient, projectId, directory, false)
      const workspaceId = `live:${directory}`
      set((current) => {
        const tasks = current.tasks.filter((task) => task.workspaceId !== workspaceId)
        const activeTaskId = tasks.some((task) => task.id === current.activeTaskId)
          ? current.activeTaskId
          : tasks[0]?.id ?? ""
        return {
          worktrees: current.worktrees.filter(
            (item) => normalizePath(item.directory) !== normalizePath(directory),
          ),
          workspaces: current.workspaces.filter((item) => item.id !== workspaceId),
          tasks,
          activeTaskId,
          actionStatus: `Removed worktree ${baseName(directory)}`,
        }
      })
      void get().refreshSettings()
    } catch (error) {
      set({ actionError: messageOf(error) })
    }
  },

  createTask: (title, options) => {
    if (liveClient) {
      void (async () => {
        try {
          const location = options?.directory
            ? { directory: options.directory }
            : await liveClient.location.get().catch(() => null)
          const directory = options?.directory ?? location?.directory ?? get().workspacePath
          const session = await createSession(liveClient, directory, title)
          const state = get()
          const workspaceId = `live:${directory}`
          const task = mapSessionTask(
            session,
            workspaceId,
            directory,
            options?.worktree ?? normalizePath(directory) !== normalizePath(state.workspacePath),
          )
          if (state.model) {
            await switchModel(liveClient, session.id, {
              id: state.model,
              providerID: state.modelProvider,
            }).catch(() => undefined)
            task.model = state.model
          }
          set((current) => ({
            tasks: [task, ...current.tasks],
            workspaces: current.workspaces.some((item) => item.id === workspaceId)
              ? current.workspaces
              : [
                  ...current.workspaces,
                  {
                    id: workspaceId,
                    name: baseName(directory),
                    path: directory,
                    branch: "",
                    dirty: false,
                    worktree: task.worktree,
                  },
                ],
            history: [...current.history, task.id],
            historyIndex: current.history.length,
            messages: {
              ...current.messages,
              [task.id]: [
                {
                  id: id(),
                  role: "system",
                  content: `Private Vulcan session · ${directory}`,
                  createdAt: new Date().toISOString(),
                },
              ],
            },
            plans: { ...current.plans, [task.id]: [] },
            diffs: { ...current.diffs, [task.id]: [] },
            terminals: { ...current.terminals, [task.id]: [] },
            activeTaskId: task.id,
            engineSessionId: task.id,
            view: "task",
          }))
        } catch (error) {
          set({ engineError: messageOf(error) })
        }
      })()
      return
    }

    set({ engineError: "The local engine is not connected." })
  },
}))

/** Remove a task locally and move to the next one (or create one if empty). */
function removeTaskLocally(taskId: string) {
  if (!useVulcanStore.getState().tasks.some((task) => task.id === taskId)) return
  let remaining = 0
  useVulcanStore.setState((state) => {
    const tasks = state.tasks.filter((item) => item.id !== taskId)
    remaining = tasks.length
    const activeTaskId =
      state.activeTaskId === taskId ? tasks[0]?.id ?? "" : state.activeTaskId
    return {
      tasks,
      activeTaskId,
      pinnedTaskIds: state.pinnedTaskIds.filter((id) => id !== taskId),
      needs: state.needs.filter((need) => need.taskId !== taskId),
      messages: Object.fromEntries(
        Object.entries(state.messages).filter(([key]) => key !== taskId),
      ),
      plans: Object.fromEntries(
        Object.entries(state.plans).filter(([key]) => key !== taskId),
      ),
      inboxes: Object.fromEntries(
        Object.entries(state.inboxes).filter(([key]) => key !== taskId),
      ),
      diffs: Object.fromEntries(
        Object.entries(state.diffs).filter(([key]) => key !== taskId),
      ),
      reviewComments: Object.fromEntries(
        Object.entries(state.reviewComments).filter(([key]) => key !== taskId),
      ),
      commits: Object.fromEntries(
        Object.entries(state.commits).filter(([key]) => key !== taskId),
      ),
    }
  })
  if (remaining === 0) {
    useVulcanStore.getState().createTask("New task")
  } else if (useVulcanStore.getState().activeTaskId) {
    void useVulcanStore.getState().hydrateTask(useVulcanStore.getState().activeTaskId)
  }
}
