import { useState, type FormEvent } from "react"
import { Plus, RefreshCw } from "lucide-react"
import { useVulcanStore } from "../../../lib/store/useVulcanStore"
import { cn } from "../../../lib/utils"
import {
  buildAutomationInput,
  formatDateTime,
  type AutomationActionType,
  type AutomationFormErrors,
  type AutomationScheduleType,
} from "../settingsHelpers"
import {
  SettingsActionNotices,
  SettingsBadge,
  SettingsButton,
  SettingsEmptyState,
  SettingsFormField,
  SettingsGroupCard,
  SettingsInput,
  SettingsNotice,
  SettingsResourceHeader,
  SettingsSelect,
  SettingsStatusDot,
  SettingsTextarea,
} from "../SettingsControls"

const SCHEDULE_OPTIONS = [
  { value: "every", label: "Every" },
  { value: "cron", label: "Cron" },
  { value: "at", label: "At" },
] as const

const ACTION_OPTIONS = [
  { value: "prompt", label: "Prompt" },
  { value: "shell", label: "Shell" },
] as const

function statusVariant(status: "active" | "paused" | "done") {
  if (status === "active") return "success" as const
  if (status === "paused") return "warning" as const
  return "neutral" as const
}

function statusLabel(automation: { status: "active" | "paused" | "done"; running: boolean }) {
  if (automation.running) return "Running"
  if (automation.status === "active") return "Active"
  if (automation.status === "paused") return "Paused"
  return "Done"
}

export function AutomationsSection() {
  const automations = useVulcanStore((state) => state.automations)
  const engine = useVulcanStore((state) => state.engine)
  const settingsLoading = useVulcanStore((state) => state.settingsLoading)
  const settingsBusy = useVulcanStore((state) => state.settingsBusy)
  const settingsError = useVulcanStore((state) => state.settingsError)
  const settingsMessage = useVulcanStore((state) => state.settingsMessage)
  const tasks = useVulcanStore((state) => state.tasks)
  const activeTaskId = useVulcanStore((state) => state.activeTaskId)
  const refreshSettings = useVulcanStore((state) => state.refreshSettings)
  const createAutomation = useVulcanStore((state) => state.createAutomation)
  const pauseAutomation = useVulcanStore((state) => state.pauseAutomation)
  const resumeAutomation = useVulcanStore((state) => state.resumeAutomation)
  const runAutomation = useVulcanStore((state) => state.runAutomation)
  const deleteAutomation = useVulcanStore((state) => state.deleteAutomation)

  const [confirmDelete, setConfirmDelete] = useState<string | null>(null)
  const [name, setName] = useState("")
  const [scheduleType, setScheduleType] = useState<AutomationScheduleType>("every")
  const [every, setEvery] = useState("")
  const [cron, setCron] = useState("")
  const [at, setAt] = useState("")
  const [actionType, setActionType] = useState<AutomationActionType>("prompt")
  const [prompt, setPrompt] = useState("")
  const [command, setCommand] = useState("")
  const [errors, setErrors] = useState<AutomationFormErrors>({})

  const engineConnected = engine.connected
  const controlsDisabled = settingsBusy || !engineConnected

  const activeTask = tasks.find((task) => task.id === activeTaskId) ?? null
  const fallbackTask = tasks[0] ?? null
  const targetTask = activeTask ?? fallbackTask

  function clearError(field: keyof AutomationFormErrors) {
    setErrors((previous) => {
      if (!previous[field]) return previous
      return { ...previous, [field]: undefined }
    })
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!engineConnected) return
    const result = buildAutomationInput({
      name,
      scheduleType,
      every,
      cron,
      at,
      actionType,
      prompt,
      command,
    })
    if (!result.input) {
      setErrors(result.errors)
      return
    }
    setErrors({})
    const sessionID = targetTask?.sessionId
    await createAutomation({
      ...result.input,
      ...(sessionID ? { sessionID } : {}),
    })
    if (!useVulcanStore.getState().settingsError) {
      setName("")
      setEvery("")
      setCron("")
      setAt("")
      setPrompt("")
      setCommand("")
      setScheduleType("every")
      setActionType("prompt")
    }
  }

  return (
    <div className="space-y-4">
      <SettingsActionNotices error={settingsError} message={settingsMessage} />
      {!engineConnected ? (
        <SettingsNotice>
          The local engine is not connected. Automations scheduled by the engine will appear here
          when it reconnects.
        </SettingsNotice>
      ) : null}

      <div className="space-y-2">
        <SettingsResourceHeader
          title="Scheduled automations"
          count={automations.length}
          actions={
            <SettingsButton
              type="button"
              variant="outline"
              size="sm"
              disabled={settingsLoading || !engineConnected}
              onClick={() => void refreshSettings()}
              aria-label="Refresh automations"
            >
              <RefreshCw
                className={cn("size-3.5", settingsLoading && "animate-spin")}
                aria-hidden="true"
              />
              Refresh
            </SettingsButton>
          }
        />

        {automations.length === 0 ? (
          <SettingsEmptyState
            title="No automations yet"
            description="Create an automation below to run a prompt or shell command on a schedule."
          />
        ) : (
          <SettingsGroupCard>
            {automations.map((automation) => (
              <div key={automation.id} className="border-t border-border px-4 py-3 first:border-t-0">
                <div className="space-y-2">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        {automation.running ? (
                          <SettingsStatusDot tone="running" pulse />
                        ) : null}
                        <span className="truncate text-ui-base font-medium text-foreground">
                          {automation.name}
                        </span>
                        <SettingsBadge variant={statusVariant(automation.status)}>
                          {statusLabel(automation)}
                        </SettingsBadge>
                      </div>
                      <p className="text-ui-sm leading-5 text-foreground-subtle">
                        {automation.triggerLabel} · {automation.actionLabel}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <SettingsButton
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={controlsDisabled || automation.running}
                        onClick={() => void runAutomation(automation.id)}
                        aria-label={`Run ${automation.name} now`}
                      >
                        {automation.running ? "Running…" : "Run now"}
                      </SettingsButton>
                      {automation.status === "active" ? (
                        <SettingsButton
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={controlsDisabled}
                          onClick={() => void pauseAutomation(automation.id)}
                          aria-label={`Pause ${automation.name}`}
                        >
                          Pause
                        </SettingsButton>
                      ) : null}
                      {automation.status === "paused" ? (
                        <SettingsButton
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={controlsDisabled}
                          onClick={() => void resumeAutomation(automation.id)}
                          aria-label={`Resume ${automation.name}`}
                        >
                          Resume
                        </SettingsButton>
                      ) : null}
                      {confirmDelete === automation.id ? (
                        <>
                          <SettingsButton
                            type="button"
                            variant="danger"
                            size="sm"
                            disabled={controlsDisabled}
                            onClick={() => {
                              setConfirmDelete(null)
                              void deleteAutomation(automation.id)
                            }}
                            aria-label={`Confirm delete ${automation.name}`}
                          >
                            Confirm delete
                          </SettingsButton>
                          <SettingsButton
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => setConfirmDelete(null)}
                          >
                            Cancel
                          </SettingsButton>
                        </>
                      ) : (
                        <SettingsButton
                          type="button"
                          variant="danger-ghost"
                          size="sm"
                          disabled={controlsDisabled}
                          onClick={() => setConfirmDelete(automation.id)}
                          aria-label={`Delete ${automation.name}`}
                        >
                          Delete
                        </SettingsButton>
                      )}
                    </div>
                  </div>

                  <dl className="grid gap-x-6 gap-y-1 text-ui-sm text-foreground-subtle sm:grid-cols-2">
                    <div className="min-w-0">
                      <dt className="inline font-medium">Next run: </dt>
                      <dd className="inline">
                        {automation.nextDueAt ? formatDateTime(automation.nextDueAt) : "—"}
                      </dd>
                    </div>
                    <div className="min-w-0">
                      <dt className="inline font-medium">Last run: </dt>
                      <dd className="inline">
                        {automation.lastRunAt
                          ? `${formatDateTime(automation.lastRunAt)}${
                              automation.lastOutcome ? ` · ${automation.lastOutcome}` : ""
                            }`
                          : "Never"}
                      </dd>
                    </div>
                    <div className="min-w-0">
                      <dt className="inline font-medium">Run count: </dt>
                      <dd className="inline tabular-nums">{automation.runCount}</dd>
                    </div>
                    {automation.directory ? (
                      <div className="min-w-0">
                        <dt className="inline font-medium">Workspace: </dt>
                        <dd className="inline break-all font-mono">{automation.directory}</dd>
                      </div>
                    ) : null}
                  </dl>

                  {automation.lastOutput ? (
                    <div className="space-y-1">
                      <div className="text-ui-sm font-medium text-foreground-subtle">
                        Last output
                      </div>
                      <pre className="max-h-32 overflow-auto whitespace-pre-wrap break-words rounded-lg border border-border bg-surface p-2 font-mono text-ui-sm leading-5 text-foreground-subtle">
                        {automation.lastOutput}
                      </pre>
                    </div>
                  ) : null}
                </div>
              </div>
            ))}
          </SettingsGroupCard>
        )}
      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-4 rounded-xl border border-border bg-card p-4"
        aria-label="Create automation"
      >
        <div className="min-w-0 space-y-1">
          <h3 className="text-ui-base font-medium text-foreground">New automation</h3>
          <p className="text-ui-sm leading-5 text-foreground-subtle">
            Run a prompt or shell command on a recurring schedule or once at a set time. The engine
            schedules and executes the work.
          </p>
          {targetTask ? (
            <p className="text-ui-sm leading-5 text-foreground-subtle">
              Runs in {activeTask ? "active task" : "first task"}:{" "}
              <span className="font-medium text-foreground">{targetTask.title}</span>
              {targetTask.sessionId ? (
                <span className="font-mono"> ({targetTask.sessionId})</span>
              ) : null}
            </p>
          ) : (
            <p className="text-ui-sm leading-5 text-warning">
              No task is open. Create or open a task before adding an automation.
            </p>
          )}
        </div>

        <SettingsFormField label="Name" htmlFor="automation-name" error={errors.name}>
          <SettingsInput
            id="automation-name"
            value={name}
            onChange={(value) => {
              setName(value)
              clearError("name")
            }}
            placeholder="Morning review"
            ariaLabel="Automation name"
            disabled={controlsDisabled}
            autoComplete="off"
          />
        </SettingsFormField>

        <div className="grid gap-4 sm:grid-cols-2">
          <SettingsFormField label="Schedule" htmlFor="automation-schedule-type">
            <SettingsSelect
              ariaLabel="Schedule type"
              value={scheduleType}
              disabled={controlsDisabled}
              options={SCHEDULE_OPTIONS}
              onChange={(value) => {
                setScheduleType(value as AutomationScheduleType)
                clearError("schedule")
              }}
            />
          </SettingsFormField>

          {scheduleType === "every" ? (
            <SettingsFormField
              label="Interval"
              htmlFor="automation-every"
              description={'Human duration such as "30 minutes" or "1 hour".'}
              error={errors.schedule}
            >
              <SettingsInput
                id="automation-every"
                value={every}
                onChange={(value) => {
                  setEvery(value)
                  clearError("schedule")
                }}
                placeholder="1 hour"
                ariaLabel="Interval"
                disabled={controlsDisabled}
                autoComplete="off"
              />
            </SettingsFormField>
          ) : scheduleType === "cron" ? (
            <SettingsFormField
              label="Cron expression"
              htmlFor="automation-cron"
              description="5 fields: minute hour day-of-month month weekday."
              error={errors.schedule}
            >
              <SettingsInput
                id="automation-cron"
                value={cron}
                onChange={(value) => {
                  setCron(value)
                  clearError("schedule")
                }}
                placeholder="0 9 * * *"
                ariaLabel="Cron expression"
                disabled={controlsDisabled}
                className="font-mono"
                autoComplete="off"
                spellCheck={false}
              />
            </SettingsFormField>
          ) : (
            <SettingsFormField
              label="Run at"
              htmlFor="automation-at"
              description="Converted to an ISO timestamp for the engine."
              error={errors.schedule}
            >
              <SettingsInput
                id="automation-at"
                type="datetime-local"
                value={at}
                onChange={(value) => {
                  setAt(value)
                  clearError("schedule")
                }}
                ariaLabel="Run at"
                disabled={controlsDisabled}
              />
            </SettingsFormField>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-[200px_minmax(0,1fr)]">
          <SettingsFormField label="Action" htmlFor="automation-action-type">
            <SettingsSelect
              ariaLabel="Action type"
              value={actionType}
              disabled={controlsDisabled}
              options={ACTION_OPTIONS}
              onChange={(value) => {
                setActionType(value as AutomationActionType)
                clearError("action")
              }}
            />
          </SettingsFormField>

          {actionType === "prompt" ? (
            <SettingsFormField label="Prompt" htmlFor="automation-prompt" error={errors.action}>
              <SettingsTextarea
                id="automation-prompt"
                rows={3}
                value={prompt}
                onChange={(value) => {
                  setPrompt(value)
                  clearError("action")
                }}
                placeholder="Review the current diff and summarize risks."
                ariaLabel="Prompt"
                disabled={controlsDisabled}
              />
            </SettingsFormField>
          ) : (
            <SettingsFormField
              label="Shell command"
              htmlFor="automation-command"
              description="Executed in the workspace directory."
              error={errors.action}
            >
              <SettingsInput
                id="automation-command"
                value={command}
                onChange={(value) => {
                  setCommand(value)
                  clearError("action")
                }}
                placeholder="npm test"
                ariaLabel="Shell command"
                disabled={controlsDisabled}
                className="font-mono"
                autoComplete="off"
                spellCheck={false}
              />
            </SettingsFormField>
          )}
        </div>

        <div className="flex justify-end">
          <SettingsButton
            type="submit"
            variant="primary"
            size="sm"
            disabled={controlsDisabled || !targetTask}
            aria-label="Create automation"
          >
            <Plus className="size-3.5" aria-hidden="true" />
            Create automation
          </SettingsButton>
        </div>
      </form>
    </div>
  )
}
