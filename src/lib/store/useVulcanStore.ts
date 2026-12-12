import { create } from "zustand"
import {
  diffsByTask,
  messagesByTask,
  modelOptions,
  needs as initialNeeds,
  plansByTask,
  tasks as initialTasks,
  terminalByTask,
} from "../data/mock"
import type {
  Approval,
  DiffFile,
  EngineStatus,
  Message,
  Need,
  PlanStep,
  Task,
  TerminalLine,
  View,
  WorkbenchTab,
} from "../data/types"

const id = () => {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID()
  return `id-${Date.now()}-${Math.random().toString(16).slice(2)}`
}

interface VulcanState {
  view: View
  activeTaskId: string
  workbenchOpen: boolean
  workbenchTab: WorkbenchTab
  commandOpen: boolean
  model: string
  tasks: Task[]
  needs: Need[]
  messages: Record<string, Message[]>
  plans: Record<string, PlanStep[]>
  diffs: Record<string, DiffFile[]>
  terminals: Record<string, TerminalLine[]>
  engine: EngineStatus

  setView: (view: View) => void
  openTask: (taskId: string) => void
  toggleWorkbench: () => void
  setWorkbenchOpen: (open: boolean) => void
  setWorkbenchTab: (tab: WorkbenchTab) => void
  setCommandOpen: (open: boolean) => void
  setModel: (model: string) => void
  setEngine: (engine: EngineStatus) => void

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

export const useVulcanStore = create<VulcanState>((set, get) => ({
  view: "task",
  activeTaskId: "auth-refresh",
  workbenchOpen: true,
  workbenchTab: "plan",
  commandOpen: false,
  model: modelOptions[0].id,
  tasks: initialTasks,
  needs: initialNeeds,
  messages: messagesByTask,
  plans: plansByTask,
  diffs: diffsByTask,
  terminals: terminalByTask,
  engine: { connected: false, mode: "mock" },

  setView: (view) => set({ view }),

  openTask: (taskId) =>
    set((state) => ({
      view: "task",
      activeTaskId: taskId,
      tasks: state.tasks.map((task) =>
        task.id === taskId ? { ...task, unread: 0 } : task,
      ),
    })),

  toggleWorkbench: () => set((state) => ({ workbenchOpen: !state.workbenchOpen })),
  setWorkbenchOpen: (open) => set({ workbenchOpen: open }),
  setWorkbenchTab: (tab) => set({ workbenchTab: tab, workbenchOpen: true }),
  setCommandOpen: (open) => set({ commandOpen: open }),
  setModel: (model) => set({ model }),
  setEngine: (engine) => set({ engine }),

  sendMessage: (taskId, text) => {
    const trimmed = text.trim()
    if (!trimmed) return

    const userMessage: Message = {
      id: id(),
      role: "user",
      content: trimmed,
      createdAt: new Date().toISOString(),
    }
    const assistantId = id()
    const assistantMessage: Message = {
      id: assistantId,
      role: "assistant",
      content: "",
      createdAt: new Date().toISOString(),
      streaming: true,
    }

    set((state) => ({
      messages: {
        ...state.messages,
        [taskId]: [...(state.messages[taskId] ?? []), userMessage, assistantMessage],
      },
      tasks: state.tasks.map((task) =>
        task.id === taskId
          ? {
              ...task,
              status: "running",
              updatedAt: new Date().toISOString(),
              progress: Math.min(0.95, task.progress + 0.02),
            }
          : task,
      ),
    }))

    window.setTimeout(() => {
      set((state) => ({
        messages: {
          ...state.messages,
          [taskId]: (state.messages[taskId] ?? []).map((message) =>
            message.id === assistantId
              ? {
                  ...message,
                  streaming: false,
                  content:
                    "I’ll take that as the next step. I’m keeping the change scoped to the current task and will surface anything that needs your approval before I continue.",
                }
              : message,
          ),
        },
      }))
    }, 700)
  },

  stopTask: (taskId) =>
    set((state) => ({
      tasks: state.tasks.map((task) =>
        task.id === taskId ? { ...task, status: "paused" as const } : task,
      ),
      messages: {
        ...state.messages,
        [taskId]: (state.messages[taskId] ?? []).map((message) =>
          message.streaming ? { ...message, streaming: false } : message,
        ),
      },
    })),

  approveApproval: (taskId, approvalId) => {
    const task = get().tasks.find((item) => item.id === taskId)
    set((state) => ({
      messages: updateApproval(state.messages, taskId, approvalId, "allowed"),
      needs: state.needs.filter(
        (need) =>
          !(need.taskId === taskId && need.kind === "approval" && need.id === "need-billing-approval"),
      ),
      tasks: state.tasks.map((item) =>
        item.id === taskId ? { ...item, status: "running" as const } : item,
      ),
      plans:
        task && state.plans[taskId]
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
    set((state) => ({
      messages: updateApproval(state.messages, taskId, approvalId, "denied"),
      needs: state.needs.filter((need) => need.taskId !== taskId || need.kind !== "approval"),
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
        if (need.kind === "failed") return { ...task, status: "running" as const }
        return { ...task, status: "running" as const }
      }),
    }))
  },

  dismissNeed: (needId) =>
    set((state) => ({ needs: state.needs.filter((item) => item.id !== needId) })),

  createTask: (title) => {
    const taskId = id()
    const newTask: Task = {
      id: taskId,
      workspaceId: "acme-web",
      title,
      goal: title,
      status: "running",
      agent: "Builder",
      model: get().model,
      progress: 0.04,
      elapsed: "0s",
      cost: 0,
      tokens: 0,
      updatedAt: new Date().toISOString(),
    }
    set((state) => ({
      tasks: [newTask, ...state.tasks],
      messages: {
        ...state.messages,
        [taskId]: [
          {
            id: id(),
            role: "assistant",
            content:
              "I’m ready. Describe the outcome you want and I’ll start by inspecting the workspace, then lay out a short plan before touching files.",
            createdAt: new Date().toISOString(),
          },
        ],
      },
      plans: {
        ...state.plans,
        [taskId]: [
          { id: id(), title: "Inspect the workspace and relevant files", status: "pending" },
          { id: id(), title: "Confirm the approach", status: "pending" },
          { id: id(), title: "Implement and verify", status: "pending" },
        ],
      },
      diffs: { ...state.diffs, [taskId]: [] },
      terminals: { ...state.terminals, [taskId]: [] },
      activeTaskId: taskId,
      view: "task",
    }))
  },
}))
