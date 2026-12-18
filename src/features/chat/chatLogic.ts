import type { EngineCommand, Message, PlanStep, TaskStatus } from "../../lib/data/types"

/**
 * Returns the slash-command prefix when the composer input is a bare slash
 * token (`/`, `/review`, `/rev`) and `null` once whitespace appears.
 */
export function slashCommandQuery(value: string): string | null {
  if (!value.startsWith("/")) return null
  if (/\s/.test(value)) return null
  return value.slice(1)
}

/** Case-insensitive prefix filter for the slash-command menu. */
export function filterSlashCommands(
  commands: EngineCommand[],
  query: string,
): EngineCommand[] {
  const needle = query.trim().toLowerCase()
  if (!needle) return commands
  return commands.filter((command) => command.name.toLowerCase().startsWith(needle))
}

/** True when a message represents an engine error row. */
export function isErrorMessage(message: Message): boolean {
  return message.error === true || message.content.startsWith("Engine error:")
}

/** True when a system row represents an engine error. */
export function isErrorSystemMessage(message: Message): boolean {
  return message.role === "system" && isErrorMessage(message)
}

/**
 * The failed-task banner sits above the composer only when the transcript
 * does not already end in an inline error system row with its own retry.
 */
export function shouldShowFailedBanner(
  status: TaskStatus,
  lastMessage: Message | undefined,
): boolean {
  return status === "failed" && !(lastMessage && isErrorSystemMessage(lastMessage))
}

/**
 * Inline plan cards hide once every step is done; the side-pane Plan tab still
 * shows the completed plan (matching ZCode's TodoPanel behavior).
 */
export function shouldShowInlinePlan(steps: PlanStep[]): boolean {
  return steps.length > 0 && steps.some((step) => step.status !== "done")
}

/** The step the inline plan card should summarize while collapsed. */
export function activePlanStep(steps: PlanStep[]): PlanStep | undefined {
  return (
    steps.find((step) => step.status === "running") ??
    steps.find((step) => step.status !== "done") ??
    steps[steps.length - 1]
  )
}

/** Last non-empty reasoning line, used as a compact streaming preview. */
export function reasoningPreview(text: string): string {
  const lines = text.replace(/\r\n?/g, "\n").split("\n")
  for (let index = lines.length - 1; index >= 0; index -= 1) {
    const line = lines[index].trim()
    if (line) return line
  }
  return ""
}
