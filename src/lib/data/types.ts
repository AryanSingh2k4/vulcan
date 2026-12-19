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
  /** True when the folder is an engine-managed git worktree. */
  worktree?: boolean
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
  /** Session this task was forked from, when known. */
  parentSessionId?: string
  /** True when the session runs inside an engine worktree. */
  worktree?: boolean
  /** Engine project id for the task's directory. */
  projectId?: string
}

/** A question field rendered by the Needs-you form for engine `form` requests. */
export interface FormQuestionField {
  key: string
  type: "string" | "number" | "integer" | "boolean" | "multiselect" | "external"
  title: string
  description?: string
  required?: boolean
  placeholder?: string
  default?: string | number | boolean | string[]
  options?: Array<{ value: string; label: string; description?: string }>
  minLength?: number
  maxLength?: number
  minimum?: number
  maximum?: number
  minItems?: number
  maxItems?: number
  url?: string
}

export interface Need {
  id: string
  taskId: string
  kind: NeedKind
  title: string
  detail: string
  createdAt: string
  urgency: Urgency
  /** Message that produced a permission approval or failed run. */
  messageId?: string
  /** Engine form id for `question` needs. */
  formId?: string
  formFields?: FormQuestionField[]
  /** Changed files attached to a `review` need. */
  files?: string[]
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
  /** Engine permission action (for example `bash` or `edit`). */
  action?: string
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
  /** True when the engine marked the run as failed. */
  error?: boolean
  /** Display names of local files attached to a user message. */
  attachments?: string[]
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
  /** Raw unified patch, kept so review comments and commit prep can use it. */
  patch?: string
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
  | "jobs"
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

/* -------------------------------------------------------------------------- */
/* Engine surfaces surfaced in settings / sidebar / review                    */
/* -------------------------------------------------------------------------- */

export interface EngineCommand {
  name: string
  description: string
}

export interface EngineSkill {
  id: string
  name: string
  description?: string
  path: string
  autoinvoke?: boolean
  content?: string
}

export interface McpServerInfo {
  name: string
  title?: string
  status: "connected" | "pending" | "disabled" | "failed" | "needs_auth" | "unknown"
  statusLabel: string
  error?: string
}

export interface PluginItem {
  id: string
  sourceType: "builtin" | "package" | "local" | "sdk" | "unknown"
  sourceLabel: string
  target?: string
  version?: string
  outdated: boolean
  updating: boolean
  status: "active" | "failed"
  error?: string
  features: string[]
}

export interface AutomationItem {
  id: string
  name: string
  directory: string
  sessionId?: string
  triggerLabel: string
  actionLabel: string
  status: "active" | "paused" | "done"
  nextDueAt?: number
  lastRunAt?: number
  lastOutcome?: string
  lastOutput?: string
  runCount: number
  running: boolean
}

export interface ProjectItem {
  id: string
  canonical: string
  name?: string
  vcs?: string
  sandboxCount: number
}

export interface WorktreeItem {
  directory: string
  name: string
  isMain: boolean
  strategy?: string
  branch?: string
  dirty?: boolean
}

export interface EngineStats {
  sessions: number
  subagents: number
  prompts: number
  steps: number
  tokens: number
  cost: number
  activeDays: number
  streak: number
  models: Array<{ model: string; provider?: string; cost?: number; tokens?: number }>
}

export interface EngineConfigState {
  shell?: string
}

export interface GitCommitInfo {
  hash: string
  message: string
}
