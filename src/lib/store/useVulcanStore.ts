import { create } from "zustand"
import type {
  AgentChoice,
  Approval,
  DiffFile,
  EngineStatus,
  Message,
  ModelChoice,
  Need,
  PlanStep,
  Task,
  TaskStatus,
  TerminalLine,
  ToolCall,
  ToolKind,
  View,
  WorkbenchTab,
  Workspace,
} from "../data/types"
import {
  createClient,
  createSession,
  getMessages,
  interrupt,
  listAgents,
  listModels,
  listSessions,
  prompt as promptSession,
  probeConnection,
  replyPermission,
  sessionDiff,
  startLocalEngine,
  subscribe,
  switchModel,
} from "../engine/opencode"
import { parsePatchFiles } from "../diff/parse"
import { readAccessMode, writeAccessMode, type AccessMode } from "../engine/accessMode"
import { workspaceGitInfo } from "../engine/git"
import { inTauri } from "../tauri"

const id = () => {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID()
  return `id-${Date.now()}-${Math.random().toString(16).slice(2)}`
}

const nowIso = (value?: number) => new Date(value ?? Date.now()).toISOString()

const baseName = (path: string) => {
  const parts = path.split(/[\\/]/).filter(Boolean)
  return parts[parts.length - 1] ?? "workspace"
}

let liveClient: any = null
let liveAbort: AbortController | null = null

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
        label: model.name ?? model.id,
        provider: model.providerID,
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
  needs: Need[]
  messages: Record<string, Message[]>
  plans: Record<string, PlanStep[]>
  diffs: Record<string, DiffFile[]>
  terminals: Record<string, TerminalLine[]>
  engine: EngineStatus
  engineBusy: boolean
  engineError: string | null
  engineSessionId: string | null
  /** Project folder the engine serves; empty until the first connection. */
  workspacePath: string
  accessMode: AccessMode

  setView: (view: View) => void
  openTask: (taskId: string) => void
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

  sendMessage: (taskId: string, text: string) => void
  stopTask: (taskId: string) => void
  approveApproval: (taskId: string, approvalId: string) => void
  denyApproval: (taskId: string, approvalId: string) => void
  resolveNeed: (needId: string) => void
  dismissNeed: (needId: string) => void
  createTask: (title: string) => void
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

function mapSessionTask(session: any, workspaceId: string, directory: string): Task {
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
    input?.path ??
    input?.command ??
    input?.pattern ??
    input?.query ??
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
      .join("\n") || state.error?.message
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
      const tools = content
        .filter((part: any) => part.type === "tool")
        .map(mapToolPart)
      result.push({
        id: message.id,
        role: "assistant",
        content: text,
        createdAt: nowIso(message.time?.created),
        streaming: !message.time?.completed,
        tools: tools.length > 0 ? tools : undefined,
      })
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

function appendSystem(taskId: string, text: string) {
  useVulcanStore.setState((state) => ({
    messages: {
      ...state.messages,
      [taskId]: [
        ...(state.messages[taskId] ?? []),
        {
          id: id(),
          role: "system",
          content: text,
          createdAt: new Date().toISOString(),
        },
      ],
    },
  }))
}

function handleEngineEvent(event: any) {
  const data = event?.data ?? {}
  const sessionID = data.sessionID ?? data.session?.id
  if (!sessionID) return
  const store = useVulcanStore.getState()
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

    case "session.tool.called":
    case "session.tool.success":
    case "session.tool.failed":
    case "session.tool.progress": {
      const messageID = data.assistantMessageID
      if (!messageID) return
      const state = data.state ?? {}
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
          .join("\n") || data.error?.message
      upsertTool(sessionID, messageID, {
        id: data.id ?? id(),
        kind: toolKind(data.name ?? state.input?.tool ?? ""),
        title: data.name ?? "Tool",
        target: toolTarget(data.input ?? state.input),
        detail: detail ? String(detail).slice(0, 1200) : undefined,
        status,
        additions: data.metadata?.additions,
        deletions: data.metadata?.deletions,
      })
      if (event.type === "session.tool.success" && ["edit", "write"].includes(toolKind(data.name ?? ""))) {
        void store.refreshDiff(sessionID)
      }
      return
    }

    case "permission.asked": {
      const permissionID = data.id
      const target = Array.isArray(data.resources) ? data.resources[0] ?? "" : ""
      const title = `Allow ${data.action ?? "action"}`
      const approval: Approval = {
        id: permissionID,
        permissionId: permissionID,
        title,
        target,
        risk: "medium",
        status: "pending",
      }
      const messageID = data.messageID ?? `permission-${permissionID}`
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
            useVulcanStore.setState({
              engineError: error instanceof Error ? error.message : String(error),
            })
          },
        )
        return
      }
      useVulcanStore.setState((state) => ({
        needs: [
          {
            id: `need-${permissionID}`,
            taskId: sessionID,
            kind: "approval",
            title,
            detail: target || (data.message ?? "The agent needs permission to continue."),
            createdAt: new Date().toISOString(),
            urgency: "high",
          },
          ...state.needs.filter((need) => need.id !== `need-${permissionID}`),
        ],
        tasks: state.tasks.map((item) =>
          item.id === sessionID ? { ...item, status: "needs_approval" as const } : item,
        ),
      }))
      return
    }

    case "permission.replied": {
      const permissionID = data.id
      useVulcanStore.setState((state) => ({
        needs: state.needs.filter((need) => need.id !== `need-${permissionID}`),
      }))
      return
    }

    case "session.status": {
      const status = data.status?.type
      if (status === "busy" || status === "retry") setTaskStatus(sessionID, "running")
      return
    }

    case "session.execution.started":
      setTaskStatus(sessionID, "running")
      return

    case "session.execution.succeeded":
      setTaskStatus(sessionID, "ready_for_review")
      void store.refreshDiff(sessionID)
      return

    case "session.execution.failed":
      setTaskStatus(sessionID, "failed")
      return

    case "session.execution.interrupted":
      setTaskStatus(sessionID, "paused")
      return

    case "session.idle":
      if (task.status === "running") setTaskStatus(sessionID, "ready_for_review")
      void store.refreshDiff(sessionID)
      return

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

    default:
      return
  }
}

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
  needs: [],
  messages: {},
  plans: {},
  diffs: {},
  terminals: {},
  engine: { connected: false, mode: "mock" },
  engineBusy: false,
  engineError: null,
  engineSessionId: null,
  workspacePath: "",
  accessMode: readAccessMode(),

  setView: (view) => set({ view }),

  openTask: (taskId) => {
    set((state) => {
      const current = state.history[state.historyIndex]
      const history =
        current === taskId
          ? state.history
          : [...state.history.slice(0, state.historyIndex + 1), taskId]
      return {
        view: "task",
        activeTaskId: taskId,
        history,
        historyIndex: current === taskId ? state.historyIndex : history.length - 1,
        tasks: state.tasks.map((task) =>
          task.id === taskId ? { ...task, unread: 0 } : task,
        ),
      }
    })
    if (!liveClient) return
    const task = get().tasks.find((item) => item.id === taskId)
    if (!task?.sessionId) return
    void (async () => {
      if ((get().messages[taskId] ?? []).length === 0) {
        const loaded = await getMessages(liveClient, task.sessionId!).catch(() => null)
        const messages = mapEngineMessages(loaded?.data ?? [])
        if (messages.length > 0) {
          set((state) => ({
            messages: { ...state.messages, [taskId]: messages },
          }))
        }
      }
      void get().refreshDiff(taskId)
    })()
  },

  toggleWorkbench: () => set((state) => ({ workbenchOpen: !state.workbenchOpen })),
  setWorkbenchOpen: (open) => set({ workbenchOpen: open }),
  setWorkbenchTab: (tab) => set({ workbenchTab: tab, workbenchOpen: true }),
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
      .then(remember)
      .catch((error: unknown) => {
        // The engine rejected the switch; don't keep claiming the new model.
        set({
          model: previous.model,
          modelProvider: previous.modelProvider,
          engineError: error instanceof Error ? error.message : String(error),
        })
      })
  },
  setEngine: (engine) => set({ engine }),

  setAccessMode: (mode) => {
    writeAccessMode(mode)
    set({ accessMode: mode })
  },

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
      set({ engineError: error instanceof Error ? error.message : String(error) })
    }
  },

  bootstrapEngine: async (directory) => {
    if (get().engineBusy) return
    // Drop the previous client/subscription before the engine is restarted in
    // another folder, otherwise stale events would land in the old task list.
    stopLiveSubscription()
    liveClient = null
    set({ engineBusy: true, engineError: null })
    try {
      const connection = await startLocalEngine(directory)
      if (!connection) {
        set({
          engineBusy: false,
          engine: { connected: false, mode: "mock" },
          engineError:
            "This browser preview is not connected to an engine. Run `npm run desktop` to launch Vulcan, or set VITE_OPENCODE_URL and VITE_OPENCODE_PASSWORD.",
        })
        return
      }

      if (!(await probeEngine(connection))) {
        throw new Error(
          `The isolated OpenCode engine is not reachable at ${connection.baseUrl}.`,
        )
      }

      const client = await createClient(connection)
      liveClient = client as LiveClient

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

      let sessions: any[] = sessionsResponse?.data ?? []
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
          })
        }
      }

      // Real repository metadata for the header chip. Best-effort: a plain
      // folder (or a browser preview) simply has no branch.
      const git = await workspaceGitInfo(workspacePath)
      if (git?.isRepository) {
        const normalize = (value: string) =>
          value.replace(/\\/g, "/").replace(/\/+$/, "").toLowerCase()
        const target = normalize(workspacePath)
        let matched = false
        for (const workspace of workspaceMap.values()) {
          if (normalize(workspace.path) !== target) continue
          workspace.branch = git.branch
          workspace.dirty = git.dirty
          matched = true
        }
        if (!matched) {
          // The engine may report the folder with a different spelling; with a
          // single scoped project there is only one workspace it can mean.
          const only = Array.from(workspaceMap.values())[0]
          if (only && workspaceMap.size === 1) {
            only.branch = git.branch
            only.dirty = git.dirty
          }
        }
      }

      const tasks = sessions.map((session: any) =>
        mapSessionTask(
          session,
          `live:${session.location?.directory ?? engineDirectory}`,
          session.location?.directory ?? engineDirectory,
        ),
      )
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
        messages: { [active.id]: messages },
        needs: [],
        plans: {},
        diffs: {},
        terminals: {},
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
        set({ engineError: error instanceof Error ? error.message : String(error) })
      })
      void get().refreshDiff(active.id)
    } catch (error) {
      liveClient = null
      set({
        engineBusy: false,
        engine: { connected: false, mode: "mock" },
        engineError: error instanceof Error ? error.message : String(error),
        tasks: [],
        workspaces: [],
        needs: [],
        messages: {},
        plans: {},
        diffs: {},
        terminals: {},
      })
    }
  },

  refreshDiff: async (taskId) => {
    if (!liveClient) return
    try {
      const response = await sessionDiff(liveClient, taskId)
      const raw: any = response
      const data = Array.isArray(raw) ? raw : (raw?.data ?? [])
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
      // A missing diff is normal before the agent changes files.
    }
  },

  sendMessage: (taskId, text) => {
    const trimmed = text.trim()
    if (!trimmed) return
    const task = get().tasks.find((item) => item.id === taskId)
    const sessionID = task?.sessionId

    if (liveClient && sessionID) {
      const userMessage: Message = {
        id: id(),
        role: "user",
        content: trimmed,
        createdAt: new Date().toISOString(),
      }
      set((state) => ({
        messages: {
          ...state.messages,
          [taskId]: [...(state.messages[taskId] ?? []), userMessage],
        },
        tasks: state.tasks.map((item) =>
          item.id === taskId
            ? { ...item, status: "running" as const, updatedAt: new Date().toISOString() }
            : item,
        ),
      }))
      void promptSession(liveClient, sessionID, trimmed).catch((error: unknown) => {
        appendSystem(taskId, `Engine error: ${error instanceof Error ? error.message : String(error)}`)
        setTaskStatus(taskId, "failed")
      })
      return
    }

    const userMessage: Message = {
      id: id(),
      role: "user",
      content: trimmed,
      createdAt: new Date().toISOString(),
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

  approveApproval: (taskId, approvalId) => {
    const task = get().tasks.find((item) => item.id === taskId)
    const approval = (get().messages[taskId] ?? [])
      .map((message) => message.approval)
      .find((item) => item?.id === approvalId)
    if (liveClient && approval?.permissionId && task?.sessionId) {
      void replyPermission(liveClient, task.sessionId, approval.permissionId, "once").catch(
        (error: unknown) => {
          set({ engineError: error instanceof Error ? error.message : String(error) })
        },
      )
    }

    set((state) => ({
      messages: updateApproval(state.messages, taskId, approvalId, "allowed"),
      needs: state.needs.filter((need) => !(need.taskId === taskId && need.kind === "approval")),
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
          set({ engineError: error instanceof Error ? error.message : String(error) })
        },
      )
    }

    set((state) => ({
      messages: updateApproval(state.messages, taskId, approvalId, "denied"),
      needs: state.needs.filter((need) => !(need.taskId === taskId && need.kind === "approval")),
      tasks: state.tasks.map((item) =>
        item.id === taskId ? { ...item, status: "paused" as const } : item,
      ),
    }))
  },

  resolveNeed: (needId) => {
    const need = get().needs.find((item) => item.id === needId)
    if (!need) return
    set((state) => ({
      needs: state.needs.filter((item) => item.id !== needId),
      tasks: state.tasks.map((task) => {
        if (task.id !== need.taskId) return task
        if (need.kind === "review") return { ...task, status: "done" as const, progress: 1 }
        return { ...task, status: "running" as const }
      }),
    }))
  },

  dismissNeed: (needId) =>
    set((state) => ({ needs: state.needs.filter((item) => item.id !== needId) })),

  createTask: (title) => {
    if (liveClient) {
      void (async () => {
        try {
          const location = await liveClient.location.get()
          const directory = location?.directory ?? ""
          const session = await createSession(liveClient, directory, title)
          const workspace = get().workspaces.find((item) => item.path === directory)
          const task = mapSessionTask(
            session,
            workspace?.id ?? `live:${directory}`,
            directory,
          )
          set((state) => ({
            tasks: [task, ...state.tasks],
            history: [...state.history, task.id],
            historyIndex: state.history.length,
            messages: {
              ...state.messages,
              [task.id]: [
                {
                  id: id(),
                  role: "system",
                  content: `Private Vulcan session · ${directory}`,
                  createdAt: new Date().toISOString(),
                },
              ],
            },
            plans: { ...state.plans, [task.id]: [] },
            diffs: { ...state.diffs, [task.id]: [] },
            terminals: { ...state.terminals, [task.id]: [] },
            activeTaskId: task.id,
            engineSessionId: task.id,
            view: "task",
          }))
        } catch (error) {
          set({ engineError: error instanceof Error ? error.message : String(error) })
        }
      })()
      return
    }

    set({ engineError: "The isolated OpenCode engine is not connected." })
  },
}))
