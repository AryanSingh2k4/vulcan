import { useState } from "react"
import { Globe2, Plus } from "lucide-react"
import { useVulcanStore } from "../../../lib/store/useVulcanStore"
import {
  isBrowserMcpServer,
  mcpStatusBadge,
  mcpStatusTone,
  playwrightMcpCommand,
} from "../settingsHelpers"
import {
  SettingsActionNotices,
  SettingsBadge,
  SettingsButton,
  SettingsEmptyState,
  SettingsGroupCard,
  SettingsNotice,
  SettingsStatusDot,
} from "../SettingsControls"

export function BrowserSection() {
  const mcpServers = useVulcanStore((state) => state.mcpServers)
  const engine = useVulcanStore((state) => state.engine)
  const settingsBusy = useVulcanStore((state) => state.settingsBusy)
  const settingsError = useVulcanStore((state) => state.settingsError)
  const settingsMessage = useVulcanStore((state) => state.settingsMessage)
  const addMcpServer = useVulcanStore((state) => state.addMcpServer)
  const removeMcpServer = useVulcanStore((state) => state.removeMcpServer)
  const connectMcpServer = useVulcanStore((state) => state.connectMcpServer)
  const disconnectMcpServer = useVulcanStore((state) => state.disconnectMcpServer)
  const [confirmRemove, setConfirmRemove] = useState<string | null>(null)

  const browserServers = mcpServers.filter(isBrowserMcpServer)
  const engineConnected = engine.connected
  const controlsDisabled = settingsBusy || !engineConnected

  async function addPlaywright() {
    await addMcpServer({
      name: "playwright",
      type: "local",
      command: playwrightMcpCommand(navigator.userAgent),
    })
  }

  return (
    <div className="space-y-4">
      <SettingsActionNotices error={settingsError} message={settingsMessage} />
      {!engineConnected ? (
        <SettingsNotice>
          The local engine is not connected. Reconnect the desktop app to manage browser MCP
          servers.
        </SettingsNotice>
      ) : null}

      <SettingsGroupCard>
        <div className="space-y-2 px-4 py-4">
          <div className="flex items-center gap-2 text-ui-base font-medium text-foreground">
            <Globe2 className="size-4 text-foreground-subtle" aria-hidden="true" />
            How browser use works
          </div>
          <p className="text-ui-base leading-6 text-foreground-subtle">
            Vulcan&apos;s side-pane Browser is a manual preview: you open pages and navigate them
            yourself. To let the agent drive its own browser, connect the Playwright MCP server,
            which exposes browser tools to the engine.
          </p>
        </div>
      </SettingsGroupCard>

      {browserServers.length === 0 ? (
        <SettingsEmptyState
          title="No browser MCP server configured"
          description="Add the Playwright MCP server to let the agent open pages and interact with them in its own browser session."
          actions={
            <SettingsButton
              type="button"
              variant="primary"
              size="sm"
              disabled={controlsDisabled}
              onClick={() => void addPlaywright()}
              aria-label="Add Playwright MCP server"
            >
              <Plus className="size-3.5" aria-hidden="true" />
              Add Playwright MCP
            </SettingsButton>
          }
        />
      ) : (
        <div className="space-y-2">
          <h3 className="text-ui-base font-medium text-foreground">Browser MCP servers</h3>
          <SettingsGroupCard>
            {browserServers.map((server) => (
              <div key={server.name} className="border-t border-border px-4 py-3 first:border-t-0">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <SettingsStatusDot
                        tone={mcpStatusTone(server.status)}
                        pulse={server.status === "pending"}
                      />
                      <span className="truncate text-ui-base font-medium text-foreground">
                        {server.name}
                      </span>
                      <SettingsBadge variant={mcpStatusBadge(server.status)}>
                        {server.statusLabel}
                      </SettingsBadge>
                    </div>
                    {server.title ? (
                      <p className="text-ui-sm text-foreground-subtle">{server.title}</p>
                    ) : null}
                    {server.error ? (
                      <p className="break-words text-ui-sm text-destructive">{server.error}</p>
                    ) : null}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {server.status === "connected" ? (
                      <SettingsButton
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={controlsDisabled}
                        onClick={() => void disconnectMcpServer(server.name)}
                        aria-label={`Disconnect ${server.name}`}
                      >
                        Disconnect
                      </SettingsButton>
                    ) : (
                      <SettingsButton
                        type="button"
                        variant="secondary"
                        size="sm"
                        disabled={controlsDisabled}
                        onClick={() => void connectMcpServer(server.name)}
                        aria-label={`Connect ${server.name}`}
                      >
                        Connect
                      </SettingsButton>
                    )}
                    {confirmRemove === server.name ? (
                      <>
                        <SettingsButton
                          type="button"
                          variant="danger"
                          size="sm"
                          disabled={controlsDisabled}
                          onClick={() => {
                            setConfirmRemove(null)
                            void removeMcpServer(server.name)
                          }}
                          aria-label={`Confirm remove ${server.name}`}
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
                      </>
                    ) : (
                      <SettingsButton
                        type="button"
                        variant="danger-ghost"
                        size="sm"
                        disabled={controlsDisabled}
                        onClick={() => setConfirmRemove(server.name)}
                        aria-label={`Remove ${server.name}`}
                      >
                        Remove
                      </SettingsButton>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </SettingsGroupCard>
        </div>
      )}
    </div>
  )
}
