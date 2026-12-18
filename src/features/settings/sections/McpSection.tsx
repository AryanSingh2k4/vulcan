import { useState, type FormEvent } from "react"
import { Plus, RefreshCw } from "lucide-react"
import { useVulcanStore } from "../../../lib/store/useVulcanStore"
import { cn } from "../../../lib/utils"
import { mcpStatusBadge, mcpStatusTone } from "../settingsHelpers"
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
  SettingsSegmentedControl,
  SettingsStatusDot,
} from "../SettingsControls"

type McpType = "local" | "remote"

export function McpSection() {
  const mcpServers = useVulcanStore((state) => state.mcpServers)
  const engine = useVulcanStore((state) => state.engine)
  const settingsLoading = useVulcanStore((state) => state.settingsLoading)
  const settingsBusy = useVulcanStore((state) => state.settingsBusy)
  const settingsError = useVulcanStore((state) => state.settingsError)
  const settingsMessage = useVulcanStore((state) => state.settingsMessage)
  const refreshSettings = useVulcanStore((state) => state.refreshSettings)
  const addMcpServer = useVulcanStore((state) => state.addMcpServer)
  const removeMcpServer = useVulcanStore((state) => state.removeMcpServer)
  const connectMcpServer = useVulcanStore((state) => state.connectMcpServer)
  const disconnectMcpServer = useVulcanStore((state) => state.disconnectMcpServer)

  const [confirmRemove, setConfirmRemove] = useState<string | null>(null)
  const [name, setName] = useState("")
  const [type, setType] = useState<McpType>("local")
  const [command, setCommand] = useState("")
  const [url, setUrl] = useState("")
  const [formError, setFormError] = useState<string | null>(null)

  const engineConnected = engine.connected
  const controlsDisabled = settingsBusy || !engineConnected

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!engineConnected) {
      setFormError("The local engine is not connected.")
      return
    }
    const trimmedName = name.trim()
    if (!trimmedName) {
      setFormError("Give the MCP server a name.")
      return
    }
    if (type === "local" && !command.trim()) {
      setFormError("Enter the command to start the local MCP server.")
      return
    }
    if (type === "remote" && !url.trim()) {
      setFormError("Enter the remote MCP server URL.")
      return
    }
    setFormError(null)
    await addMcpServer({
      name: trimmedName,
      type,
      ...(type === "local" ? { command: command.trim() } : { url: url.trim() }),
    })
    if (!useVulcanStore.getState().settingsError) {
      setName("")
      setCommand("")
      setUrl("")
    }
  }

  return (
    <div className="space-y-4">
      <SettingsActionNotices error={settingsError} message={settingsMessage} />
      {!engineConnected ? (
        <SettingsNotice>
          The local engine is not connected. Start the desktop app to add or connect MCP servers.
        </SettingsNotice>
      ) : null}

      <div className="space-y-2">
        <SettingsResourceHeader
          title="Configured servers"
          count={mcpServers.length}
          actions={
            <SettingsButton
              type="button"
              variant="outline"
              size="sm"
              disabled={settingsLoading || !engineConnected}
              onClick={() => void refreshSettings()}
              aria-label="Refresh MCP servers"
            >
              <RefreshCw
                className={cn("size-3.5", settingsLoading && "animate-spin")}
                aria-hidden="true"
              />
              Refresh
            </SettingsButton>
          }
        />
        {mcpServers.length === 0 ? (
          <SettingsEmptyState
            title="No MCP servers configured"
            description="Add a local or remote Model Context Protocol server below to expose extra tools to the engine."
          />
        ) : (
          <SettingsGroupCard>
            {mcpServers.map((server) => (
              <div key={server.name} className="border-t border-border px-4 py-3 first:border-t-0">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex min-w-0 flex-1 items-start gap-3">
                    <span className="mt-1 flex size-8 shrink-0 items-center justify-center rounded-lg bg-surface">
                      <SettingsStatusDot
                        tone={mcpStatusTone(server.status)}
                        pulse={server.status === "pending"}
                        label={server.statusLabel}
                      />
                    </span>
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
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
        )}
      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-4 rounded-xl border border-border bg-card p-4"
        aria-label="Add MCP server"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="text-ui-base font-medium text-foreground">Add server</h3>
            <p className="mt-1 text-ui-sm leading-5 text-foreground-subtle">
              Local servers are launched by command. Remote servers connect over HTTP.
            </p>
          </div>
          <SettingsSegmentedControl
            ariaLabel="MCP server type"
            value={type}
            options={[
              { value: "local", label: "Local" },
              { value: "remote", label: "Remote" },
            ]}
            onChange={(next) => {
              setType(next)
              setFormError(null)
            }}
            disabled={controlsDisabled}
          />
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <SettingsFormField label="Name" htmlFor="mcp-server-name">
            <SettingsInput
              id="mcp-server-name"
              value={name}
              onChange={(value) => {
                setName(value)
                setFormError(null)
              }}
              placeholder="my-mcp-server"
              ariaLabel="MCP server name"
              disabled={controlsDisabled}
              autoComplete="off"
              spellCheck={false}
            />
          </SettingsFormField>
          {type === "local" ? (
            <SettingsFormField
              label="Command"
              htmlFor="mcp-server-command"
              description="Executable and arguments, separated by spaces."
            >
              <SettingsInput
                id="mcp-server-command"
                value={command}
                onChange={(value) => {
                  setCommand(value)
                  setFormError(null)
                }}
                placeholder="npx -y @modelcontextprotocol/server-memory"
                ariaLabel="MCP server command"
                disabled={controlsDisabled}
                className="font-mono"
                autoComplete="off"
                spellCheck={false}
              />
            </SettingsFormField>
          ) : (
            <SettingsFormField label="URL" htmlFor="mcp-server-url">
              <SettingsInput
                id="mcp-server-url"
                type="url"
                value={url}
                onChange={(value) => {
                  setUrl(value)
                  setFormError(null)
                }}
                placeholder="https://mcp.example.com/mcp"
                ariaLabel="MCP server URL"
                disabled={controlsDisabled}
                autoComplete="off"
                spellCheck={false}
              />
            </SettingsFormField>
          )}
        </div>

        {formError ? (
          <p role="alert" className="text-ui-sm text-destructive">
            {formError}
          </p>
        ) : null}

        <div className="flex justify-end">
          <SettingsButton
            type="submit"
            variant="primary"
            size="sm"
            disabled={controlsDisabled}
            aria-label="Add MCP server"
          >
            <Plus className="size-3.5" aria-hidden="true" />
            Add server
          </SettingsButton>
        </div>
      </form>
    </div>
  )
}
