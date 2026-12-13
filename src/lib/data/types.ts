export type View = "task" | "needs" | "settings"

export type TaskStatus =
  | "idle"
  | "running"
  | "needs_approval"
  | "needs_input"
  | "ready_for_review"
  | "done"
  | "failed"
  | "paused"

export type NeedKind = "approval" | "question" | "review" | "failed" | "stalled"

export type Urgency = "low" | "normal" | "high"

export interface Workspace {
  id: string
  name: string
  path: string
  branch: string
  dirty: boolean
}

export interface Task {
  id: string
  workspaceId: string
  title: string
  goal: string
  status: TaskStatus
  agent: string
  model: string
  progress: number
  elapsed: string
  cost: number
  tokens: number
  updatedAt: string
  unread?: number
  sessionId?: string
  directory?: string
}

export interface Need {
  id: string
  taskId: string
  kind: NeedKind
  title: string
  detail: string
  createdAt: string
  urgency: Urgency
}

export type ToolKind = "read" | "edit" | "write" | "bash" | "search" | "task" | "web"
export type ToolStatus = "running" | "done" | "failed" | "awaiting_approval"

export interface ToolCall {
  id: string
  kind: ToolKind
  title: string
  target?: string
  detail?: string
  status: ToolStatus
  duration?: string
  additions?: number
  deletions?: number
}

export interface Approval {
  id: string
  toolCallId?: string
  title: string
  target: string
  risk: "low" | "medium" | "high"
  additions?: number
  deletions?: number
  status: "pending" | "allowed" | "denied"
  permissionId?: string
}

export interface Message {
  id: string
  role: "user" | "assistant" | "system"
  content: string
  createdAt: string
  tools?: ToolCall[]
  approval?: Approval
  streaming?: boolean
  reasoning?: string
}

export interface PlanStep {
  id: string
  title: string
  status: "done" | "running" | "pending"
  detail?: string
}

export interface DiffLine {
  type: "context" | "add" | "remove" | "hunk"
  oldNumber?: number
  newNumber?: number
  content: string
}

export interface DiffFile {
  path: string
  status: "modified" | "added" | "deleted" | "renamed"
  additions: number
  deletions: number
  lines: DiffLine[]
}

export interface TerminalLine {
  type: "command" | "output" | "success" | "error" | "muted"
  content: string
}

export type WorkbenchTab =
  | "launcher"
  | "plan"
  | "tasks"
  | "changes"
  | "terminal"
  | "files"
  | "browser"

export interface EngineStatus {
  connected: boolean
  mode: "mock" | "opencode"
  version?: string
  baseUrl?: string
  password?: string
  pid?: number
  workspace?: string
}

export interface ModelChoice {
  id: string
  providerID: string
  label: string
  provider: string
}

export interface AgentChoice {
  id: string
  name: string
  mode: string
  description?: string
}
