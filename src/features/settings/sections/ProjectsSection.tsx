import { FolderOpen, RefreshCw } from "lucide-react"
import { useVulcanStore } from "../../../lib/store/useVulcanStore"
import { cn } from "../../../lib/utils"
import { baseName } from "../settingsHelpers"
import {
  SettingsActionNotices,
  SettingsBadge,
  SettingsButton,
  SettingsEmptyState,
  SettingsGroupCard,
  SettingsNotice,
  SettingsResourceHeader,
} from "../SettingsControls"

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

  const engineConnected = engine.connected

  return (
    <div className="space-y-4">
      <SettingsActionNotices error={settingsError ?? engineError} message={settingsMessage} />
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
            {projects.map((project) => (
              <div
                key={project.id || project.canonical}
                className="border-t border-border px-4 py-3 first:border-t-0"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className="truncate text-ui-base font-medium text-foreground">
                    {project.name?.trim() || baseName(project.canonical) || project.id}
                  </span>
                  {project.vcs ? (
                    <SettingsBadge variant="outline">{project.vcs}</SettingsBadge>
                  ) : null}
                  <SettingsBadge variant="neutral">
                    {project.sandboxCount} {project.sandboxCount === 1 ? "sandbox" : "sandboxes"}
                  </SettingsBadge>
                </div>
                <p className="mt-1 break-all font-mono text-ui-sm text-foreground-subtle">
                  {project.canonical || "No path reported"}
                </p>
              </div>
            ))}
          </SettingsGroupCard>
        )}
      </div>

      <SettingsNotice>
        Projects are tracked by the local engine from the workspace folder and its git worktrees.
        Opening a workspace folder restarts the engine in the selected directory.
      </SettingsNotice>
    </div>
  )
}
