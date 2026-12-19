import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react"
import { LoaderCircle, Pencil, RefreshCw, ShieldCheck, Trash2 } from "lucide-react"
import {
  getLocation,
  listPendingPermissions,
  listSavedPermissions,
  removeSavedPermission,
  type EnginePermissionRequest,
  type EngineSavedPermission,
  updateSavedPermission,
} from "../../../lib/engine/extras"
import { replyPermission } from "../../../lib/engine/opencode"
import { useEngineEvents } from "../../../lib/engine/useEngineEvents"
import { getLiveClient, useVulcanStore } from "../../../lib/store/useVulcanStore"
import { cn } from "../../../lib/utils"
import { formatDateTime } from "../settingsHelpers"
import {
  buildSavedPermissionPatch,
  filterSavedPermissions,
  formatPermissionSource,
  resolvePermissionTaskTitle,
} from "../settingsEngineHelpers"
import {
  SettingsActionNotices,
  SettingsBadge,
  SettingsButton,
  SettingsEmptyState,
  SettingsGroupCard,
  SettingsInput,
  SettingsNotice,
  SettingsResourceHeader,
} from "../SettingsControls"

const PERMISSION_EVENTS = [
  "permission.asked",
  "permission.replied",
  "session.permissions",
] as const

const messageOf = (error: unknown) => (error instanceof Error ? error.message : String(error))

export function PermissionsSection() {
  const tasks = useVulcanStore((state) => state.tasks)
  const engine = useVulcanStore((state) => state.engine)
  const workspacePath = useVulcanStore((state) => state.workspacePath)
  const storeProjectId = useVulcanStore((state) => state.projectId)

  const engineConnected = engine.connected
  const [savedRules, setSavedRules] = useState<EngineSavedPermission[]>([])
  const [pending, setPending] = useState<EnginePermissionRequest[]>([])
  const [loaded, setLoaded] = useState(false)
  const [refreshing, setRefreshing] = useState(false)
  const [savedError, setSavedError] = useState<string | null>(null)
  const [pendingError, setPendingError] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [actionMessage, setActionMessage] = useState<string | null>(null)

  const [filter, setFilter] = useState("")
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editAction, setEditAction] = useState("")
  const [editResource, setEditResource] = useState("")
  const [editError, setEditError] = useState<string | null>(null)
  const [savingEdit, setSavingEdit] = useState(false)
  const [confirmRemoveId, setConfirmRemoveId] = useState<string | null>(null)
  const [removingId, setRemovingId] = useState<string | null>(null)
  const [actingKey, setActingKey] = useState<string | null>(null)

  const load = useCallback(async () => {
    const client = getLiveClient()
    if (!client) {
      setLoaded(true)
      return
    }
    setRefreshing(true)
    setSavedError(null)
    setPendingError(null)
    try {
      let projectId = useVulcanStore.getState().projectId
      if (!projectId) {
        const location = (await getLocation(client).catch(() => null)) as
          | { project?: { id?: string } }
          | null
        projectId = location?.project?.id ?? null
      }
      const directory = useVulcanStore.getState().workspacePath || undefined
      const [savedResult, pendingResult] = await Promise.allSettled([
        listSavedPermissions(client, projectId ?? undefined),
        listPendingPermissions(client, directory),
      ])
      if (savedResult.status === "fulfilled") {
        setSavedRules(savedResult.value)
      } else {
        setSavedError(messageOf(savedResult.reason))
      }
      if (pendingResult.status === "fulfilled") {
        setPending(pendingResult.value)
      } else {
        setPendingError(messageOf(pendingResult.reason))
      }
    } finally {
      setRefreshing(false)
      setLoaded(true)
    }
  }, [])

  useEffect(() => {
    if (!engineConnected) return
    void load()
  }, [engineConnected, workspacePath, storeProjectId, load])

  useEngineEvents(() => {
    void load()
  }, PERMISSION_EVENTS)

  const visibleSavedRules = useMemo(
    () => filterSavedPermissions(savedRules, filter),
    [savedRules, filter],
  )

  function clearNotices() {
    setActionError(null)
    setActionMessage(null)
    setSavedError(null)
    setPendingError(null)
  }

  function startEdit(rule: EngineSavedPermission) {
    setEditingId(rule.id)
    setEditAction(rule.action)
    setEditResource(rule.resource)
    setEditError(null)
    setConfirmRemoveId(null)
  }

  function cancelEdit() {
    setEditingId(null)
    setEditError(null)
  }

  async function handleSaveEdit(event: FormEvent<HTMLFormElement>, rule: EngineSavedPermission) {
    event.preventDefault()
    if (savingEdit) return
    const client = getLiveClient()
    if (!client) {
      setEditError("The local engine is not connected.")
      return
    }
    const { patch, error } = buildSavedPermissionPatch(rule, {
      action: editAction,
      resource: editResource,
    })
    if (error || !patch) {
      setEditError(error ?? "No changes to save.")
      return
    }
    setEditError(null)
    setSavingEdit(true)
    setActionError(null)
    setActionMessage(null)
    try {
      await updateSavedPermission(client, rule.id, patch)
      setActionMessage("Saved permission rule updated.")
      setEditingId(null)
      await load()
    } catch (cause) {
      setEditError(messageOf(cause))
    } finally {
      setSavingEdit(false)
    }
  }

  async function handleRemove(rule: EngineSavedPermission) {
    const client = getLiveClient()
    if (!client) {
      setActionError("The local engine is not connected.")
      return
    }
    setRemovingId(rule.id)
    setActionError(null)
    setActionMessage(null)
    try {
      await removeSavedPermission(client, rule.id)
      setConfirmRemoveId(null)
      if (editingId === rule.id) setEditingId(null)
      setActionMessage("Removed saved permission rule.")
      await load()
    } catch (cause) {
      setActionError(messageOf(cause))
    } finally {
      setRemovingId(null)
    }
  }

  async function handleReply(
    request: EnginePermissionRequest,
    decision: "once" | "always" | "reject",
  ) {
    const client = getLiveClient()
    if (!client) {
      setActionError("The local engine is not connected.")
      return
    }
    const key = `${request.id}:${decision}`
    setActingKey(key)
    setActionError(null)
    setActionMessage(null)
    try {
      await replyPermission(client, request.sessionID, request.id, decision)
      setActionMessage(
        decision === "once"
          ? "Approved request once."
          : decision === "always"
            ? "Approved and saved the rule for future requests."
            : "Denied permission request.",
      )
      await load()
    } catch (cause) {
      setActionError(messageOf(cause))
    } finally {
      setActingKey(null)
    }
  }

  const combinedError = [savedError, pendingError, actionError].filter(Boolean).join(" ")

  return (
    <div className="space-y-4">
      <SettingsActionNotices
        error={combinedError || null}
        message={actionMessage}
        onDismiss={combinedError || actionMessage ? clearNotices : undefined}
      />
      {!engineConnected ? (
        <SettingsNotice>
          The local engine is not connected. Saved permission rules and pending requests will load
          once it reconnects.
        </SettingsNotice>
      ) : null}
      {!loaded && engineConnected ? (
        <SettingsNotice>Loading saved permission rules and pending requests…</SettingsNotice>
      ) : null}

      {loaded ? (
        <>
          <div className="space-y-2">
            <SettingsResourceHeader
              title="Pending requests"
              count={pending.length}
              actions={
                <SettingsButton
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={refreshing || !engineConnected}
                  onClick={() => void load()}
                  aria-label="Refresh permission rules and pending requests"
                >
                  <RefreshCw
                    className={cn("size-3.5", refreshing && "animate-spin")}
                    aria-hidden="true"
                  />
                  Refresh
                </SettingsButton>
              }
            />
            {pending.length === 0 ? (
              <SettingsEmptyState
                title="No pending permission requests"
                description="The local engine is not waiting for an approval decision on any requests in this workspace."
              />
            ) : (
              <SettingsGroupCard>
                {pending.map((request) => {
                  const taskTitle = resolvePermissionTaskTitle(tasks, request.sessionID)
                  const sourceLabel = formatPermissionSource(request.source)
                  const busy = actingKey !== null
                  return (
                    <div
                      key={request.id}
                      className="border-t border-border px-4 py-3 first:border-t-0"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0 flex-1 space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <SettingsBadge variant="warning">{request.action}</SettingsBadge>
                            <span className="truncate text-ui-sm text-foreground-subtle">
                              {taskTitle ? `Task: ${taskTitle}` : `Session ${request.sessionID}`}
                            </span>
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {request.resources.length > 0 ? (
                              request.resources.map((resource, index) => (
                                <span
                                  key={`${request.id}-resource-${index}`}
                                  className="max-w-full break-all rounded-md bg-surface px-2 py-0.5 font-mono text-ui-sm text-foreground"
                                >
                                  {resource}
                                </span>
                              ))
                            ) : (
                              <span className="text-ui-sm text-foreground-subtle">
                                No resources reported.
                              </span>
                            )}
                          </div>
                          {request.message ? (
                            <p className="break-words text-ui-base leading-6 text-foreground-subtle">
                              {request.message}
                            </p>
                          ) : null}
                          {sourceLabel ? (
                            <p className="break-words font-mono text-ui-sm text-foreground-subtle">
                              Source: {sourceLabel}
                            </p>
                          ) : null}
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <SettingsButton
                            type="button"
                            variant="secondary"
                            size="sm"
                            disabled={busy}
                            onClick={() => void handleReply(request, "once")}
                            aria-label={`Approve once: ${request.action}`}
                          >
                            {actingKey === `${request.id}:once` ? (
                              <LoaderCircle className="size-3.5 animate-spin" aria-hidden="true" />
                            ) : null}
                            Approve once
                          </SettingsButton>
                          <SettingsButton
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={busy}
                            onClick={() => void handleReply(request, "always")}
                            aria-label={`Always allow: ${request.action}`}
                          >
                            {actingKey === `${request.id}:always` ? (
                              <LoaderCircle className="size-3.5 animate-spin" aria-hidden="true" />
                            ) : null}
                            Always allow
                          </SettingsButton>
                          <SettingsButton
                            type="button"
                            variant="danger-ghost"
                            size="sm"
                            disabled={busy}
                            onClick={() => void handleReply(request, "reject")}
                            aria-label={`Deny: ${request.action}`}
                          >
                            {actingKey === `${request.id}:reject` ? (
                              <LoaderCircle className="size-3.5 animate-spin" aria-hidden="true" />
                            ) : null}
                            Deny
                          </SettingsButton>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </SettingsGroupCard>
            )}
          </div>

          <div className="space-y-2">
            <SettingsResourceHeader title="Saved rules" count={savedRules.length} />
            {savedRules.length > 0 ? (
              <SettingsInput
                value={filter}
                onChange={setFilter}
                placeholder="Filter saved rules by action or resource"
                ariaLabel="Filter saved rules"
                autoComplete="off"
                spellCheck={false}
              />
            ) : null}
            {savedRules.length === 0 ? (
              <SettingsEmptyState
                title="No saved permission rules"
                description="Rules saved with “Always allow” or defined in the engine configuration will appear here."
              />
            ) : visibleSavedRules.length === 0 ? (
              <SettingsEmptyState
                title="No matching saved rules"
                description={`No saved permission rules match “${filter.trim()}”.`}
                actions={
                  <SettingsButton
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setFilter("")}
                    aria-label="Clear saved rule filter"
                  >
                    Clear filter
                  </SettingsButton>
                }
              />
            ) : (
              <SettingsGroupCard>
                {visibleSavedRules.map((rule) => {
                  const editing = editingId === rule.id
                  const confirming = confirmRemoveId === rule.id
                  const removing = removingId === rule.id
                  return (
                    <div
                      key={rule.id}
                      className="border-t border-border px-4 py-3 first:border-t-0"
                    >
                      {editing ? (
                        <form
                          onSubmit={(event) => void handleSaveEdit(event, rule)}
                          className="space-y-3"
                          aria-label={`Edit saved rule ${rule.action} ${rule.resource}`}
                        >
                          <div className="grid gap-2 sm:grid-cols-2">
                            <div className="space-y-1">
                              <label
                                htmlFor={`permission-action-${rule.id}`}
                                className="block text-ui-sm font-medium text-foreground-subtle"
                              >
                                Action
                              </label>
                              <SettingsInput
                                id={`permission-action-${rule.id}`}
                                value={editAction}
                                onChange={(value) => {
                                  setEditAction(value)
                                  setEditError(null)
                                }}
                                ariaLabel="Permission rule action"
                                disabled={savingEdit}
                                autoComplete="off"
                                spellCheck={false}
                                className="font-mono"
                              />
                            </div>
                            <div className="space-y-1">
                              <label
                                htmlFor={`permission-resource-${rule.id}`}
                                className="block text-ui-sm font-medium text-foreground-subtle"
                              >
                                Resource
                              </label>
                              <SettingsInput
                                id={`permission-resource-${rule.id}`}
                                value={editResource}
                                onChange={(value) => {
                                  setEditResource(value)
                                  setEditError(null)
                                }}
                                ariaLabel="Permission rule resource"
                                disabled={savingEdit}
                                autoComplete="off"
                                spellCheck={false}
                                className="font-mono"
                              />
                            </div>
                          </div>
                          {editError ? (
                            <p role="alert" className="text-ui-sm text-destructive">
                              {editError}
                            </p>
                          ) : null}
                          <div className="flex flex-wrap items-center justify-end gap-2">
                            <SettingsButton
                              type="button"
                              variant="ghost"
                              size="sm"
                              disabled={savingEdit}
                              onClick={cancelEdit}
                            >
                              Cancel
                            </SettingsButton>
                            <SettingsButton
                              type="submit"
                              variant="primary"
                              size="sm"
                              disabled={savingEdit}
                              aria-label="Save permission rule changes"
                            >
                              {savingEdit ? (
                                <LoaderCircle
                                  className="size-3.5 animate-spin"
                                  aria-hidden="true"
                                />
                              ) : null}
                              Save
                            </SettingsButton>
                          </div>
                        </form>
                      ) : (
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="min-w-0 flex-1 space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <ShieldCheck
                                className="size-4 shrink-0 text-foreground-subtle"
                                aria-hidden="true"
                              />
                              <SettingsBadge variant="accent">{rule.action}</SettingsBadge>
                              <span className="min-w-0 break-all font-mono text-ui-base text-foreground">
                                {rule.resource}
                              </span>
                            </div>
                            <p className="text-ui-sm text-foreground-subtle">
                              Created {formatDateTime(rule.time?.created)} · Updated{" "}
                              {formatDateTime(rule.time?.updated)}
                            </p>
                          </div>
                          <div className="flex flex-wrap items-center gap-2">
                            {confirming ? (
                              <>
                                <SettingsButton
                                  type="button"
                                  variant="danger"
                                  size="sm"
                                  disabled={removing}
                                  onClick={() => void handleRemove(rule)}
                                  aria-label={`Confirm remove rule ${rule.action} ${rule.resource}`}
                                >
                                  {removing ? (
                                    <LoaderCircle
                                      className="size-3.5 animate-spin"
                                      aria-hidden="true"
                                    />
                                  ) : null}
                                  Confirm remove
                                </SettingsButton>
                                <SettingsButton
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  disabled={removing}
                                  onClick={() => setConfirmRemoveId(null)}
                                >
                                  Cancel
                                </SettingsButton>
                              </>
                            ) : (
                              <>
                                <SettingsButton
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  onClick={() => startEdit(rule)}
                                  aria-label={`Edit rule ${rule.action} ${rule.resource}`}
                                >
                                  <Pencil className="size-3.5" aria-hidden="true" />
                                  Edit
                                </SettingsButton>
                                <SettingsButton
                                  type="button"
                                  variant="danger-ghost"
                                  size="sm"
                                  onClick={() => setConfirmRemoveId(rule.id)}
                                  aria-label={`Remove rule ${rule.action} ${rule.resource}`}
                                >
                                  <Trash2 className="size-3.5" aria-hidden="true" />
                                  Remove
                                </SettingsButton>
                              </>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  )
                })}
              </SettingsGroupCard>
            )}
          </div>
        </>
      ) : null}
    </div>
  )
}
