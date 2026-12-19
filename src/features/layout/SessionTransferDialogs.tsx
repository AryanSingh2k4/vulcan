import { FileJson2, FolderOpen, LoaderCircle } from "lucide-react"
import { useEffect, useState } from "react"
import { Button } from "../../components/ui/button"
import type { Task } from "../../lib/data/types"
import { importSession } from "../../lib/engine/extras"
import { getLiveClient, useVulcanStore } from "../../lib/store/useVulcanStore"
import { DialogError, DialogShell } from "./TaskDialogs"
import {
  resolveImportedSessionId,
  sessionTransferTitle,
  type SessionTransferData,
} from "./sessionTransfer"

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

/**
 * Imports a validated session export into the live engine, then refreshes the
 * task list and opens the imported task when it can be found.
 */
export function ImportSessionDialog({
  open,
  onOpenChange,
  task,
  fileName,
  data,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  task?: Task
  fileName: string
  data: SessionTransferData
}) {
  const workspacePath = useVulcanStore((state) => state.workspacePath)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!open) return
    setError(null)
    setBusy(false)
  }, [open, fileName, data.info.id])

  const title = sessionTransferTitle(data)
  const destination = task?.directory || workspacePath || ""
  const messageCount = data.messages.length

  async function handleImport() {
    if (busy) return
    setError(null)
    useVulcanStore.getState().clearActionStatus()
    const client = getLiveClient()
    if (!client) {
      const message = "The engine is not connected."
      useVulcanStore.setState({ actionError: message, actionStatus: null })
      setError(message)
      return
    }
    setBusy(true)
    try {
      const result = await importSession(client, data, destination || undefined)
      const importedId = resolveImportedSessionId(result, data.info.id)
      await useVulcanStore.getState().syncSessionsFromEngine()
      const syncError = useVulcanStore.getState().actionError
      if (syncError) {
        const message = `Imported session ${importedId}, but refreshing the task list failed: ${syncError}`
        useVulcanStore.setState({ actionError: message, actionStatus: null })
        setError(message)
        setBusy(false)
        return
      }
      const importedTask = useVulcanStore
        .getState()
        .tasks.find((item) => item.id === importedId || item.sessionId === importedId)
      if (importedTask) useVulcanStore.getState().openTask(importedTask.id)
      useVulcanStore.setState({
        actionError: null,
        actionStatus: importedTask
          ? `Imported session "${title}"`
          : `Imported session ${importedId}. Refresh the task list if it is not shown.`,
      })
      setBusy(false)
      onOpenChange(false)
    } catch (cause) {
      const message = messageOf(cause)
      useVulcanStore.setState({ actionError: message, actionStatus: null })
      setError(message)
      setBusy(false)
    }
  }

  return (
    <DialogShell
      open={open}
      onOpenChange={(next) => {
        if (!busy) onOpenChange(next)
      }}
      title="Import session"
      description="Import this session transcript into the engine."
    >
      <div className="space-y-3">
        <div className="flex min-w-0 items-start gap-2.5 rounded-xl border border-border/60 bg-surface px-3 py-2.5">
          <FileJson2 className="mt-0.5 size-4 shrink-0 text-foreground-subtle" aria-hidden="true" />
          <div className="min-w-0 flex-1 space-y-0.5">
            <div className="truncate text-ui-sm font-medium text-foreground" title={fileName}>
              {fileName}
            </div>
            <div className="truncate text-ui-sm text-foreground-subtle" title={title}>
              {title}
            </div>
            <div
              className="truncate font-mono text-ui-xs text-foreground-subtlest"
              title={data.info.id}
            >
              {data.info.id}
            </div>
          </div>
        </div>

        <dl className="space-y-1.5 rounded-xl border border-border/60 bg-surface px-3 py-2.5 text-ui-sm">
          <div className="flex min-w-0 gap-2">
            <dt className="shrink-0 text-foreground-subtle">Messages</dt>
            <dd className="ml-auto text-foreground">
              {messageCount} {messageCount === 1 ? "message" : "messages"}
            </dd>
          </div>
          <div className="flex min-w-0 gap-2">
            <dt className="shrink-0 text-foreground-subtle">Source folder</dt>
            <dd
              className="ml-auto min-w-0 truncate font-mono text-ui-xs text-foreground-subtle"
              title={data.info.location.directory}
            >
              {data.info.location.directory}
            </dd>
          </div>
          <div className="flex min-w-0 items-start gap-2">
            <dt className="flex shrink-0 items-center gap-1 text-foreground-subtle">
              <FolderOpen className="size-3.5" aria-hidden="true" />
              Import into
            </dt>
            <dd
              className="ml-auto min-w-0 truncate font-mono text-ui-xs text-foreground-subtle"
              title={destination || "Engine default folder"}
            >
              {destination || "Engine default folder"}
            </dd>
          </div>
        </dl>

        {error ? <DialogError message={error} /> : null}

        <div className="flex justify-end gap-2 pt-1">
          <Button
            type="button"
            variant="secondary"
            size="md"
            disabled={busy}
            autoFocus
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="primary"
            size="md"
            disabled={busy}
            onClick={() => void handleImport()}
          >
            {busy ? (
              <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
            ) : null}
            Import session
          </Button>
        </div>
      </div>
    </DialogShell>
  )
}


