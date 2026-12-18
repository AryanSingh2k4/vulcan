import { useState, type FormEvent } from "react"
import { Plus, RefreshCw } from "lucide-react"
import { useVulcanStore } from "../../../lib/store/useVulcanStore"
import { cn } from "../../../lib/utils"
import { baseName } from "../settingsHelpers"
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
} from "../SettingsControls"

export function WorktreesSection() {
  const worktrees = useVulcanStore((state) => state.worktrees)
  const tasks = useVulcanStore((state) => state.tasks)
  const engine = useVulcanStore((state) => state.engine)
  const settingsError = useVulcanStore((state) => state.settingsError)
  const settingsMessage = useVulcanStore((state) => state.settingsMessage)
  const actionError = useVulcanStore((state) => state.actionError)
  const actionStatus = useVulcanStore((state) => state.actionStatus)
  const clearActionStatus = useVulcanStore((state) => state.clearActionStatus)
  const refreshWorktrees = useVulcanStore((state) => state.refreshWorktrees)
  const createWorktreeTask = useVulcanStore((state) => state.createWorktreeTask)
  const removeWorktree = useVulcanStore((state) => state.removeWorktree)
  const openTask = useVulcanStore((state) => state.openTask)
  const setView = useVulcanStore((state) => state.setView)

  const [confirmRemove, setConfirmRemove] = useState<string | null>(null)
  const [refreshing, setRefreshing] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [name, setName] = useState("")
  const [branch, setBranch] = useState("")
  const [title, setTitle] = useState("")
  const [formError, setFormError] = useState<string | null>(null)

  const engineConnected = engine.connected

  async function handleRefresh() {
    if (refreshing) return
    setRefreshing(true)
    try {
      await refreshWorktrees()
    } finally {
      setRefreshing(false)
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!engineConnected) {
      setFormError("The local engine is not connected.")
      return
    }
    const trimmedName = name.trim()
    if (!trimmedName) {
      setFormError('Give the worktree a name, for example "fix-auth".')
      return
    }
    setFormError(null)
    setSubmitting(true)
    try {
      await createWorktreeTask({
        name: trimmedName,
        ...(branch.trim() ? { branch: branch.trim() } : {}),
        ...(title.trim() ? { title: title.trim() } : {}),
      })
      if (!useVulcanStore.getState().actionError) {
        setName("")
        setBranch("")
        setTitle("")
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="space-y-4">
      <SettingsActionNotices
        error={actionError}
        message={actionStatus}
        onDismiss={actionError || actionStatus ? clearActionStatus : undefined}
      />
      <SettingsActionNotices error={settingsError} message={settingsMessage} />
      {!engineConnected ? (
        <SettingsNotice>
          The local engine is not connected. Worktrees managed by the engine will appear here when
          it reconnects.
        </SettingsNotice>
      ) : null}

      <div className="space-y-2">
        <SettingsResourceHeader
          title="Managed worktrees"
          count={worktrees.length}
          actions={
            <SettingsButton
              type="button"
              variant="outline"
              size="sm"
              disabled={refreshing || !engineConnected}
              onClick={() => void handleRefresh()}
              aria-label="Refresh worktrees"
            >
              <RefreshCw
                className={cn("size-3.5", refreshing && "animate-spin")}
                aria-hidden="true"
              />
              Refresh
            </SettingsButton>
          }
        />

        {worktrees.length === 0 ? (
          <SettingsEmptyState
            title="No worktrees yet"
            description="Create a worktree task below to give parallel work its own isolated checkout and engine session."
          />
        ) : (
          <SettingsGroupCard>
            {worktrees.map((worktree) => {
              const worktreeTasks = tasks.filter(
                (task) => task.workspaceId === `live:${worktree.directory}`,
              )
              const displayName = worktree.name || baseName(worktree.directory)
              return (
                <div
                  key={worktree.directory}
                  className="border-t border-border px-4 py-3 first:border-t-0"
                >
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="truncate text-ui-base font-medium text-foreground">
                            {displayName}
                          </span>
                          {worktree.isMain ? (
                            <SettingsBadge variant="accent">Main</SettingsBadge>
                          ) : null}
                          {worktree.branch ? (
                            <SettingsBadge variant="outline">{worktree.branch}</SettingsBadge>
                          ) : null}
                          {worktree.dirty ? (
                            <SettingsBadge variant="warning">Dirty</SettingsBadge>
                          ) : null}
                          {worktree.strategy ? (
                            <SettingsBadge variant="neutral">{worktree.strategy}</SettingsBadge>
                          ) : null}
                        </div>
                        <p className="break-all font-mono text-ui-sm text-foreground-subtle">
                          {worktree.directory}
                        </p>
                      </div>
                      {!worktree.isMain ? (
                        confirmRemove === worktree.directory ? (
                          <div className="flex flex-wrap items-center gap-2">
                            <SettingsButton
                              type="button"
                              variant="danger"
                              size="sm"
                              disabled={!engineConnected}
                              onClick={() => {
                                setConfirmRemove(null)
                                void removeWorktree(worktree.directory)
                              }}
                              aria-label={`Confirm remove ${displayName}`}
                            >
                              Confirm remove
                            </SettingsButton>
                            <SettingsButton
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => setConfirmRemove(null)}
                            >
                              Cancel
                            </SettingsButton>
                          </div>
                        ) : (
                          <SettingsButton
                            type="button"
                            variant="danger-ghost"
                            size="sm"
                            disabled={!engineConnected}
                            onClick={() => setConfirmRemove(worktree.directory)}
                            aria-label={`Remove ${displayName}`}
                          >
                            Remove
                          </SettingsButton>
                        )
                      ) : null}
                    </div>

                    {worktreeTasks.length > 0 ? (
                      <div className="space-y-1.5 rounded-lg border border-border bg-surface px-3 py-2">
                        <div className="text-ui-sm font-medium text-foreground-subtle">
                          Tasks in this worktree
                        </div>
                        {worktreeTasks.map((task) => (
                          <div
                            key={task.id}
                            className="flex flex-wrap items-center justify-between gap-2"
                          >
                            <span className="min-w-0 truncate text-ui-base text-foreground">
                              {task.title}
                            </span>
                            <SettingsButton
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                openTask(task.id)
                                setView("task")
                              }}
                              aria-label={`Open task ${task.title}`}
                            >
                              Open
                            </SettingsButton>
                          </div>
                        ))}
                      </div>
                    ) : null}
                  </div>
                </div>
              )
            })}
          </SettingsGroupCard>
        )}
      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-4 rounded-xl border border-border bg-card p-4"
        aria-label="Create worktree task"
      >
        <div className="min-w-0 space-y-1">
          <h3 className="text-ui-base font-medium text-foreground">New worktree task</h3>
          <p className="text-ui-sm leading-5 text-foreground-subtle">
            Creates an isolated git worktree for the current project and a new task session inside
            it. Worktrees are managed by the engine under its data directory.
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <SettingsFormField label="Worktree name" htmlFor="worktree-name" error={formError ?? undefined}>
            <SettingsInput
              id="worktree-name"
              value={name}
              onChange={(value) => {
                setName(value)
                setFormError(null)
              }}
              placeholder="fix-auth"
              ariaLabel="Worktree name"
              disabled={submitting || !engineConnected}
              autoComplete="off"
              spellCheck={false}
            />
          </SettingsFormField>
          <SettingsFormField
            label="Base branch or commit (optional)"
            htmlFor="worktree-branch"
            description="An existing branch or commit to start from. Leave empty for the current HEAD."
          >
            <SettingsInput
              id="worktree-branch"
              value={branch}
              onChange={setBranch}
              placeholder="master"
              ariaLabel="Base branch or commit"
              disabled={submitting || !engineConnected}
              autoComplete="off"
              spellCheck={false}
            />
          </SettingsFormField>
          <SettingsFormField label="Task title (optional)" htmlFor="worktree-title">
            <SettingsInput
              id="worktree-title"
              value={title}
              onChange={setTitle}
              placeholder="Fix auth redirect"
              ariaLabel="Task title"
              disabled={submitting || !engineConnected}
              autoComplete="off"
            />
          </SettingsFormField>
        </div>

        <div className="flex justify-end">
          <SettingsButton
            type="submit"
            variant="primary"
            size="sm"
            disabled={submitting || !engineConnected}
            aria-label="Create worktree task"
          >
            <Plus className="size-3.5" aria-hidden="true" />
            {submitting ? "Creating…" : "Create worktree"}
          </SettingsButton>
        </div>
      </form>

      <SettingsNotice>
        Vulcan worktrees are created and tracked by the local engine under its data directory.
        Removing a worktree asks the engine to remove it from the project along with its task
        sessions.
      </SettingsNotice>
    </div>
  )
}
