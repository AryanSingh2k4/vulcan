import { useRef, useState, type FormEvent } from "react"
import * as Dialog from "@radix-ui/react-dialog"
import { FolderOpen, LoaderCircle, Pencil, RefreshCw, X } from "lucide-react"
import { updateProject } from "../../../lib/engine/extras"
import { listProjects } from "../../../lib/engine/opencode"
import { getLiveClient, useVulcanStore } from "../../../lib/store/useVulcanStore"
import type { ProjectItem } from "../../../lib/data/types"
import { cn } from "../../../lib/utils"
import { baseName } from "../settingsHelpers"
import {
  buildProjectUpdatePayload,
  type ProjectEditValues,
} from "../settingsEngineHelpers"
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

const EMPTY_VALUES: ProjectEditValues = { name: "", color: "", startCommand: "" }

const messageOf = (error: unknown) => (error instanceof Error ? error.message : String(error))

export function ProjectsSection() {
  const projects = useVulcanStore((state) => state.projects)
  const engine = useVulcanStore((state) => state.engine)
  const engineBusy = useVulcanStore((state) => state.engineBusy)
  const engineError = useVulcanStore((state) => state.engineError)
  const settingsLoading = useVulcanStore((state) => state.settingsLoading)
  const settingsError = useVulcanStore((state) => state.settingsError)
  const settingsMessage = useVulcanStore((state) => state.settingsMessage)
  const refreshSettings = useVulcanStore((state) => state.refreshSettings)
  const openWorkspace = useVulcanStore((state) => state.openWorkspace)

  const [editingProject, setEditingProject] = useState<ProjectItem | null>(null)
  const [baseline, setBaseline] = useState<ProjectEditValues>(EMPTY_VALUES)
  const [draft, setDraft] = useState<ProjectEditValues>(EMPTY_VALUES)
  const [dialogLoading, setDialogLoading] = useState(false)
  const [dialogError, setDialogError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [localNotice, setLocalNotice] = useState<string | null>(null)
  const [localError, setLocalError] = useState<string | null>(null)
  const editRequestRef = useRef(0)

  const engineConnected = engine.connected

  async function openEditDialog(project: ProjectItem) {
    const requestId = editRequestRef.current + 1
    editRequestRef.current = requestId
    const initial: ProjectEditValues = {
      name: project.name?.trim() ?? "",
      color: "",
      startCommand: "",
    }
    setEditingProject(project)
    setBaseline(initial)
    setDraft(initial)
    setDialogError(null)
    setDialogLoading(true)
    const client = getLiveClient()
    if (client) {
      try {
        const rawProjects = await listProjects(client)
        if (editRequestRef.current !== requestId) return
        const raw =
          rawProjects.find((item: any) => item?.id === project.id) ??
          rawProjects.find((item: any) => item?.canonical === project.canonical)
        if (raw) {
          const loaded: ProjectEditValues = {
            name: typeof raw.name === "string" ? raw.name : initial.name,
            color: typeof raw.icon?.color === "string" ? raw.icon.color : "",
            startCommand:
              typeof raw.commands?.start === "string" ? raw.commands.start : "",
          }
          setBaseline(loaded)
          setDraft(loaded)
        }
      } catch {
        // Keep the values already known from the store.
      }
    }
    if (editRequestRef.current === requestId) setDialogLoading(false)
  }

  function closeEditDialog() {
    if (saving) return
    editRequestRef.current += 1
    setEditingProject(null)
    setDialogError(null)
    setDialogLoading(false)
  }

  async function handleSaveProject(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!editingProject || saving || dialogLoading) return
    const client = getLiveClient()
    if (!client) {
      setDialogError("The local engine is not connected.")
      return
    }
    const { payload, error } = buildProjectUpdatePayload(editingProject.id, baseline, draft)
    if (error || !payload) {
      setDialogError(error ?? "No project changes to save.")
      return
    }
    setSaving(true)
    setDialogError(null)
    try {
      await updateProject(client, payload)
      await refreshSettings()
      const refreshError = useVulcanStore.getState().settingsError
      editRequestRef.current += 1
      setEditingProject(null)
      if (refreshError) {
        setLocalError(`Project updated, but refreshing settings failed: ${refreshError}`)
        setLocalNotice(null)
      } else {
        setLocalError(null)
        setLocalNotice("Project settings updated.")
      }
    } catch (cause) {
      setDialogError(messageOf(cause))
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-4">
      <SettingsActionNotices error={settingsError ?? engineError} message={settingsMessage} />
      <SettingsActionNotices
        error={localError}
        message={localNotice}
        onDismiss={
          localError || localNotice
            ? () => {
                setLocalError(null)
                setLocalNotice(null)
              }
            : undefined
        }
      />
      {!engineConnected ? (
        <SettingsNotice>
          No engine is connected to a workspace. Use “Open workspace folder” to choose a project
          folder and start the local engine there.
        </SettingsNotice>
      ) : null}

      <div className="space-y-2">
        <SettingsResourceHeader
          title="Projects"
          count={projects.length}
          actions={
            <>
              <SettingsButton
                type="button"
                variant="primary"
                size="sm"
                disabled={engineBusy}
                onClick={() => void openWorkspace()}
                aria-label="Open workspace folder"
              >
                <FolderOpen className="size-3.5" aria-hidden="true" />
                Open workspace folder
              </SettingsButton>
              <SettingsButton
                type="button"
                variant="outline"
                size="sm"
                disabled={settingsLoading || !engineConnected}
                onClick={() => void refreshSettings()}
                aria-label="Refresh projects"
              >
                <RefreshCw
                  className={cn("size-3.5", settingsLoading && "animate-spin")}
                  aria-hidden="true"
                />
                Refresh
              </SettingsButton>
            </>
          }
        />

        {projects.length === 0 ? (
          <SettingsEmptyState
            title="No projects reported"
            description="Projects are folders registered with the local engine. Open a workspace folder or refresh after the engine connects."
            actions={
              <SettingsButton
                type="button"
                variant="outline"
                size="sm"
                disabled={engineBusy}
                onClick={() => void openWorkspace()}
                aria-label="Open workspace folder"
              >
                <FolderOpen className="size-3.5" aria-hidden="true" />
                Open workspace folder
              </SettingsButton>
            }
          />
        ) : (
          <SettingsGroupCard>
            {projects.map((project) => {
              const displayName =
                project.name?.trim() || baseName(project.canonical) || project.id
              return (
                <div
                  key={project.id || project.canonical}
                  className="border-t border-border px-4 py-3 first:border-t-0"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="truncate text-ui-base font-medium text-foreground">
                          {displayName}
                        </span>
                        {project.vcs ? (
                          <SettingsBadge variant="outline">{project.vcs}</SettingsBadge>
                        ) : null}
                        <SettingsBadge variant="neutral">
                          {project.sandboxCount}{" "}
                          {project.sandboxCount === 1 ? "sandbox" : "sandboxes"}
                        </SettingsBadge>
                      </div>
                      <p className="mt-1 break-all font-mono text-ui-sm text-foreground-subtle">
                        {project.canonical || "No path reported"}
                      </p>
                    </div>
                    <SettingsButton
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={!engineConnected || !project.id}
                      onClick={() => void openEditDialog(project)}
                      aria-label={`Edit project ${displayName}`}
                    >
                      <Pencil className="size-3.5" aria-hidden="true" />
                      Edit
                    </SettingsButton>
                  </div>
                </div>
              )
            })}
          </SettingsGroupCard>
        )}
      </div>

      <SettingsNotice>
        Projects are tracked by the local engine from the workspace folder and its git worktrees.
        Opening a workspace folder restarts the engine in the selected directory.
      </SettingsNotice>

      <Dialog.Root
        open={editingProject !== null}
        onOpenChange={(open) => {
          if (!open) closeEditDialog()
        }}
      >
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 animate-vulcan-fade-in bg-background/75 backdrop-blur-[2px]" />
          <Dialog.Content className="fixed left-1/2 top-1/2 z-50 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 animate-vulcan-slide-up rounded-2xl border border-border-strong bg-popover p-5 text-foreground shadow-panel outline-none">
            <div className="min-w-0 space-y-1.5 pr-9">
              <Dialog.Title className="text-ui-lg font-semibold tracking-tight text-foreground">
                Edit project
              </Dialog.Title>
              <Dialog.Description className="text-ui-sm leading-5 text-foreground-subtle">
                {editingProject
                  ? `Update settings for ${editingProject.name?.trim() || baseName(editingProject.canonical) || editingProject.id}. Only changed fields are sent to the engine.`
                  : "Update project settings."}
              </Dialog.Description>
            </div>
            <Dialog.Close asChild>
              <button
                type="button"
                aria-label="Close project editor"
                disabled={saving}
                className="absolute right-4 top-4 grid size-7 place-items-center rounded-lg text-foreground-subtle transition-colors hover:bg-hover hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-border-focused disabled:opacity-45"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            </Dialog.Close>

            <form onSubmit={(event) => void handleSaveProject(event)} className="mt-4 space-y-3">
              {dialogLoading ? (
                <SettingsNotice>Loading project settings…</SettingsNotice>
              ) : null}
              <SettingsFormField
                label="Name"
                htmlFor="project-edit-name"
                description="Display name shown for this project in Vulcan and the engine."
              >
                <SettingsInput
                  id="project-edit-name"
                  value={draft.name}
                  onChange={(value) => {
                    setDraft((previous) => ({ ...previous, name: value }))
                    setDialogError(null)
                  }}
                  placeholder="Project name"
                  ariaLabel="Project name"
                  disabled={dialogLoading || saving}
                  autoComplete="off"
                  spellCheck={false}
                />
              </SettingsFormField>
              <SettingsFormField
                label="Icon color"
                htmlFor="project-edit-color"
                description="Hex color such as #4f46e5. Clear the field to remove the color."
              >
                <SettingsInput
                  id="project-edit-color"
                  value={draft.color}
                  onChange={(value) => {
                    setDraft((previous) => ({ ...previous, color: value }))
                    setDialogError(null)
                  }}
                  placeholder="#4f46e5"
                  ariaLabel="Project icon color hex"
                  disabled={dialogLoading || saving}
                  autoComplete="off"
                  spellCheck={false}
                  className="font-mono"
                />
              </SettingsFormField>
              <SettingsFormField
                label="Start command"
                htmlFor="project-edit-start"
                description="Command the engine runs to start this project."
              >
                <SettingsInput
                  id="project-edit-start"
                  value={draft.startCommand}
                  onChange={(value) => {
                    setDraft((previous) => ({ ...previous, startCommand: value }))
                    setDialogError(null)
                  }}
                  placeholder="npm run dev"
                  ariaLabel="Project start command"
                  disabled={dialogLoading || saving}
                  autoComplete="off"
                  spellCheck={false}
                  className="font-mono"
                />
              </SettingsFormField>

              {dialogError ? <SettingsNotice tone="error">{dialogError}</SettingsNotice> : null}

              <div className="flex justify-end gap-2 pt-1">
                <SettingsButton
                  type="button"
                  variant="secondary"
                  size="md"
                  disabled={saving}
                  onClick={closeEditDialog}
                >
                  Cancel
                </SettingsButton>
                <SettingsButton
                  type="submit"
                  variant="primary"
                  size="md"
                  disabled={dialogLoading || saving}
                  aria-label="Save project changes"
                >
                  {saving ? (
                    <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
                  ) : null}
                  Save
                </SettingsButton>
              </div>
            </form>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  )
}
