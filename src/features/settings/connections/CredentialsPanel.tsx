import { useState, type FormEvent } from "react"
import { Plus } from "lucide-react"
import {
  activateCredential,
  createCredential,
  removeCredential,
  updateCredential,
  type EngineCredentialInfo,
} from "../../../lib/engine/extras"
import { getLiveClient } from "../../../lib/store/useVulcanStore"
import {
  SettingsBadge,
  SettingsButton,
  SettingsEmptyState,
  SettingsFormField,
  SettingsGroupCard,
  SettingsInput,
  SettingsResourceHeader,
} from "../SettingsControls"
import {
  buildKeyCredentialInput,
  credentialDisplayLabel,
  credentialTypeLabel,
  credentialValueType,
  errorMessage,
} from "../connectionsHelpers"
import { PasswordInput } from "./PasswordInput"

export interface CredentialsPanelProps {
  credentials: EngineCredentialInfo[]
  disabled: boolean
  onRefresh: () => Promise<boolean>
  onError: (message: string) => void
  onMessage: (message: string) => void
  onClearNotice: () => void
}

export function CredentialsPanel({
  credentials,
  disabled,
  onRefresh,
  onError,
  onMessage,
  onClearNotice,
}: CredentialsPanelProps) {
  const [editingID, setEditingID] = useState<string | null>(null)
  const [editLabel, setEditLabel] = useState("")
  const [confirmRemoveID, setConfirmRemoveID] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [integrationID, setIntegrationID] = useState("")
  const [label, setLabel] = useState("")
  const [keyValue, setKeyValue] = useState("")

  const controlsDisabled = disabled || busy

  async function handleActivate(credential: EngineCredentialInfo) {
    onClearNotice()
    const client = getLiveClient()
    if (!client) {
      onError("The local engine is not connected.")
      return
    }
    setBusy(true)
    try {
      await activateCredential(client, credential.id)
      const ok = await onRefresh()
      if (ok) onMessage(`Activated ${credentialDisplayLabel(credential)}.`)
    } catch (error) {
      onError(errorMessage(error))
    } finally {
      setBusy(false)
    }
  }

  async function handleRemove(credential: EngineCredentialInfo) {
    onClearNotice()
    setConfirmRemoveID(null)
    const client = getLiveClient()
    if (!client) {
      onError("The local engine is not connected.")
      return
    }
    setBusy(true)
    try {
      await removeCredential(client, credential.id)
      if (editingID === credential.id) {
        setEditingID(null)
        setEditLabel("")
      }
      const ok = await onRefresh()
      if (ok) onMessage(`Removed ${credentialDisplayLabel(credential)}.`)
    } catch (error) {
      onError(errorMessage(error))
    } finally {
      setBusy(false)
    }
  }

  async function handleRename(event: FormEvent<HTMLFormElement>, credential: EngineCredentialInfo) {
    event.preventDefault()
    onClearNotice()
    const trimmed = editLabel.trim()
    if (!trimmed) {
      onError("Enter a label for the credential.")
      return
    }
    const client = getLiveClient()
    if (!client) {
      onError("The local engine is not connected.")
      return
    }
    setBusy(true)
    try {
      await updateCredential(client, credential.id, trimmed)
      setEditingID(null)
      setEditLabel("")
      const ok = await onRefresh()
      if (ok) onMessage(`Renamed credential to ${trimmed}.`)
    } catch (error) {
      onError(errorMessage(error))
    } finally {
      setBusy(false)
    }
  }

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    onClearNotice()
    const result = buildKeyCredentialInput({ integrationID, label, key: keyValue })
    if (!result.input) {
      onError(
        result.errors.integrationID ??
          result.errors.label ??
          result.errors.key ??
          "Check the credential details.",
      )
      return
    }
    const client = getLiveClient()
    if (!client) {
      onError("The local engine is not connected.")
      return
    }
    setBusy(true)
    try {
      await createCredential(client, result.input)
      setIntegrationID("")
      setLabel("")
      setKeyValue("")
      const ok = await onRefresh()
      if (ok) onMessage(`Added credential ${result.input.label}.`)
    } catch (error) {
      onError(errorMessage(error))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <SettingsResourceHeader title="Credentials" count={credentials.length} />
        {credentials.length === 0 ? (
          <SettingsEmptyState
            title="No credentials stored"
            description="The engine reported no stored credentials. Add a key credential below or connect an integration."
          />
        ) : (
          <SettingsGroupCard>
            {credentials.map((credential) => {
              const displayLabel = credentialDisplayLabel(credential)
              const editing = editingID === credential.id
              const confirming = confirmRemoveID === credential.id
              const valueType = credentialValueType(credential)
              return (
                <div
                  key={credential.id}
                  className="border-t border-border px-4 py-3 first:border-t-0"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 flex-1 space-y-1">
                      {editing ? (
                        <form
                          onSubmit={(event) => void handleRename(event, credential)}
                          className="flex flex-wrap items-center gap-2"
                          aria-label={`Rename ${displayLabel}`}
                        >
                          <SettingsInput
                            id={`credential-label-${credential.id}`}
                            value={editLabel}
                            onChange={setEditLabel}
                            placeholder="Credential label"
                            ariaLabel={`Label for ${displayLabel}`}
                            disabled={controlsDisabled}
                            autoComplete="off"
                            className="max-w-xs"
                          />
                          <SettingsButton
                            type="submit"
                            variant="primary"
                            size="sm"
                            disabled={controlsDisabled}
                            aria-label={`Save label for ${displayLabel}`}
                          >
                            Save
                          </SettingsButton>
                          <SettingsButton
                            type="button"
                            variant="ghost"
                            size="sm"
                            disabled={controlsDisabled}
                            onClick={() => {
                              setEditingID(null)
                              setEditLabel("")
                            }}
                          >
                            Cancel
                          </SettingsButton>
                        </form>
                      ) : (
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="truncate text-ui-base font-medium text-foreground">
                            {displayLabel}
                          </span>
                          {credential.active ? (
                            <SettingsBadge variant="success">Active</SettingsBadge>
                          ) : null}
                          <SettingsBadge variant="outline">
                            {credentialTypeLabel(valueType)}
                          </SettingsBadge>
                        </div>
                      )}
                      <p className="break-all text-ui-sm text-foreground-subtle">
                        Integration{" "}
                        <span className="font-mono text-foreground">{credential.integrationID}</span>
                      </p>
                    </div>
                    {!editing ? (
                      <div className="flex flex-wrap items-center gap-2">
                        {!credential.active ? (
                          <SettingsButton
                            type="button"
                            variant="secondary"
                            size="sm"
                            disabled={controlsDisabled}
                            onClick={() => void handleActivate(credential)}
                            aria-label={`Activate ${displayLabel}`}
                          >
                            Activate
                          </SettingsButton>
                        ) : null}
                        <SettingsButton
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={controlsDisabled}
                          onClick={() => {
                            onClearNotice()
                            setConfirmRemoveID(null)
                            setEditingID(credential.id)
                            setEditLabel(credential.label ?? "")
                          }}
                          aria-label={`Rename ${displayLabel}`}
                        >
                          Rename
                        </SettingsButton>
                        {confirming ? (
                          <>
                            <SettingsButton
                              type="button"
                              variant="danger"
                              size="sm"
                              disabled={controlsDisabled}
                              onClick={() => void handleRemove(credential)}
                              aria-label={`Confirm remove ${displayLabel}`}
                            >
                              Confirm remove
                            </SettingsButton>
                            <SettingsButton
                              type="button"
                              variant="ghost"
                              size="sm"
                              disabled={controlsDisabled}
                              onClick={() => setConfirmRemoveID(null)}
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
                            onClick={() => {
                              onClearNotice()
                              setConfirmRemoveID(credential.id)
                            }}
                            aria-label={`Remove ${displayLabel}`}
                          >
                            Remove
                          </SettingsButton>
                        )}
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
        onSubmit={(event) => void handleCreate(event)}
        className="space-y-4 rounded-xl border border-border bg-card p-4"
        aria-label="Add key credential"
      >
        <div className="min-w-0 space-y-1">
          <h3 className="text-ui-base font-medium text-foreground">Add key credential</h3>
          <p className="text-ui-sm leading-5 text-foreground-subtle">
            Stores an API key with the engine and activates it for its integration. The key is never
            shown again.
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <SettingsFormField label="Integration ID" htmlFor="credential-integration-id">
            <SettingsInput
              id="credential-integration-id"
              value={integrationID}
              onChange={setIntegrationID}
              placeholder="openai"
              ariaLabel="Credential integration ID"
              disabled={controlsDisabled}
              autoComplete="off"
              spellCheck={false}
            />
          </SettingsFormField>
          <SettingsFormField label="Label" htmlFor="credential-label-new">
            <SettingsInput
              id="credential-label-new"
              value={label}
              onChange={setLabel}
              placeholder="Personal key"
              ariaLabel="Credential label"
              disabled={controlsDisabled}
              autoComplete="off"
            />
          </SettingsFormField>
        </div>

        <SettingsFormField
          label="API key"
          htmlFor="credential-key"
          description="Sent directly to the local engine and stored as a secret credential."
        >
          <PasswordInput
            id="credential-key"
            value={keyValue}
            onChange={setKeyValue}
            placeholder="sk-..."
            ariaLabel="Credential API key"
            disabled={controlsDisabled}
            autoComplete="off"
          />
        </SettingsFormField>

        <div className="flex justify-end">
          <SettingsButton
            type="submit"
            variant="primary"
            size="sm"
            disabled={controlsDisabled}
            aria-label="Add key credential"
          >
            <Plus className="size-3.5" aria-hidden="true" />
            Add credential
          </SettingsButton>
        </div>
      </form>
    </div>
  )
}
