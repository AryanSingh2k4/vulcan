import * as DropdownMenu from "@radix-ui/react-dropdown-menu"
import {
  Archive,
  Download,
  FolderInput,
  GitFork,
  MoreHorizontal,
  Pencil,
  Pin,
  Trash2,
  Upload,
} from "lucide-react"
import { useRef, useState } from "react"
import type { Task } from "../../lib/data/types"
import { exportSession, moveSession } from "../../lib/engine/extras"
import { readTextFile, writeTextFile } from "../../lib/native/files"
import { getLiveClient, useVulcanStore } from "../../lib/store/useVulcanStore"
import { inTauri } from "../../lib/tauri"
import { cn } from "../../lib/utils"
import { ImportSessionDialog } from "./SessionTransferDialogs"
import {
  downloadSessionExportInBrowser,
  pickSessionFileInBrowser,
} from "./sessionTransferBrowser"
import {
  isSameDirectory,
  parseSessionJson,
  pathBaseName,
  safeExportFilename,
  SESSION_FILE_FILTER_NAME,
  serializeSessionExport,
  type SessionTransferData,
} from "./sessionTransfer"
import { DeleteTaskDialog, ErrorNotice, RenameTaskDialog } from "./TaskDialogs"

const itemClassName =
  "flex min-h-8 cursor-default select-none items-center gap-2 rounded-md px-2 py-1.5 text-ui-base text-foreground outline-none data-[highlighted]:bg-menu-hover data-[disabled]:pointer-events-none data-[disabled]:opacity-50"

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

export function TaskActionsMenu({
  task,
  ariaLabel,
  triggerClassName,
  align = "start",
  side = "bottom",
  showErrorNotice = true,
}: {
  task: Task
  ariaLabel?: string
  triggerClassName?: string
  align?: "start" | "center" | "end"
  side?: "top" | "right" | "bottom" | "left"
  /** Render a dismissible error toast when Fork/Archive fails. Sidebar shows its own notice. */
  showErrorNotice?: boolean
}) {
  const forkTask = useVulcanStore((state) => state.forkTask)
  const archiveTask = useVulcanStore((state) => state.archiveTask)
  const pinned = useVulcanStore((state) => state.pinnedTaskIds.includes(task.id))
  const [dialog, setDialog] = useState<"rename" | "delete" | null>(null)
  const [importSelection, setImportSelection] = useState<{
    fileName: string
    data: SessionTransferData
  } | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const pendingDialog = useRef(false)
  const busyRef = useRef(false)
  const label = ariaLabel ?? `Task actions for ${task.title}`

  function beginBusy(): boolean {
    if (busyRef.current) return false
    busyRef.current = true
    setBusy(true)
    return true
  }

  function endBusy() {
    busyRef.current = false
    setBusy(false)
  }

  function reportError(message: string) {
    useVulcanStore.setState({ actionError: message, actionStatus: null })
    if (showErrorNotice) setNotice(message)
  }

  function reportSuccess(message: string) {
    useVulcanStore.setState({ actionError: null, actionStatus: message })
    setNotice(null)
  }

  async function runAction(action: () => Promise<void>) {
    if (!beginBusy()) return
    try {
      setNotice(null)
      useVulcanStore.getState().clearActionStatus()
      await action()
      const actionError = useVulcanStore.getState().actionError
      if (actionError && showErrorNotice) setNotice(actionError)
    } finally {
      endBusy()
    }
  }

  function openDialog(next: "rename" | "delete") {
    pendingDialog.current = true
    setDialog(next)
  }

  async function handleExport() {
    if (!beginBusy()) return
    try {
      setNotice(null)
      useVulcanStore.getState().clearActionStatus()
      const client = getLiveClient()
      if (!client) {
        reportError("The engine is not connected.")
        return
      }
      if (!task.sessionId) {
        reportError("This task has no engine session to export.")
        return
      }
      const payload = await exportSession(client, task.sessionId)
      if (
        !payload ||
        typeof payload !== "object" ||
        !payload.info ||
        typeof payload.info !== "object" ||
        !Array.isArray(payload.messages)
      ) {
        reportError("The engine returned an invalid session export.")
        return
      }
      const json = serializeSessionExport(payload)
      const filename = safeExportFilename(task.title)
      if (inTauri()) {
        const { save } = await import("@tauri-apps/plugin-dialog")
        const path = await save({
          title: "Export session",
          defaultPath: filename,
          filters: [{ name: SESSION_FILE_FILTER_NAME, extensions: ["json"] }],
        })
        if (!path) return
        await writeTextFile(path, json)
        reportSuccess(`Exported session to ${path}`)
        return
      }
      downloadSessionExportInBrowser(filename, json)
      reportSuccess(`Exported session to ${filename}`)
    } catch (cause) {
      reportError(errorMessage(cause))
    } finally {
      endBusy()
    }
  }

  async function handleImport() {
    if (!beginBusy()) return
    pendingDialog.current = true
    let openedDialog = false
    try {
      setNotice(null)
      useVulcanStore.getState().clearActionStatus()
      const client = getLiveClient()
      if (!client) {
        reportError("The engine is not connected.")
        return
      }
      let fileName = ""
      let text = ""
      if (inTauri()) {
        const { open } = await import("@tauri-apps/plugin-dialog")
        const selection = await open({
          multiple: false,
          title: "Import session",
          filters: [{ name: SESSION_FILE_FILTER_NAME, extensions: ["json"] }],
        })
        if (typeof selection !== "string" || selection.trim().length === 0) return
        fileName = pathBaseName(selection) || selection
        text = await readTextFile(selection)
      } else {
        const file = await pickSessionFileInBrowser()
        if (!file) return
        fileName = file.name
        text = await file.text()
      }
      const parsed = parseSessionJson(text)
      if (!parsed.ok) {
        reportError(parsed.error)
        return
      }
      openedDialog = true
      pendingDialog.current = true
      setImportSelection({ fileName, data: parsed.data })
    } catch (cause) {
      reportError(errorMessage(cause))
    } finally {
      if (!openedDialog) pendingDialog.current = false
      endBusy()
    }
  }

  async function handleMove() {
    if (!beginBusy()) return
    try {
      setNotice(null)
      useVulcanStore.getState().clearActionStatus()
      const client = getLiveClient()
      if (!client) {
        reportError("The engine is not connected.")
        return
      }
      if (!task.sessionId) {
        reportError("This task has no engine session to move.")
        return
      }
      if (!inTauri()) {
        reportError(
          "Moving a task to another folder requires the desktop app. Run `npm run desktop`.",
        )
        return
      }
      const { open } = await import("@tauri-apps/plugin-dialog")
      const selection = await open({
        directory: true,
        multiple: false,
        title: "Move task to folder",
      })
      if (typeof selection !== "string" || selection.trim().length === 0) return
      const currentDirectory = task.directory || useVulcanStore.getState().workspacePath
      if (isSameDirectory(selection, currentDirectory)) {
        useVulcanStore.setState({
          actionError: null,
          actionStatus: `This task is already in ${selection}.`,
        })
        return
      }
      await moveSession(client, task.sessionId, selection)
      // The store updates the task's folder when the engine emits `session.moved`.
      reportSuccess(`Moved task to ${selection}`)
    } catch (cause) {
      reportError(errorMessage(cause))
    } finally {
      endBusy()
    }
  }

  return (
    <>
      <DropdownMenu.Root modal={false}>
        <DropdownMenu.Trigger asChild>
          <button
            type="button"
            aria-label={label}
            title={label}
            className={cn(
              "grid size-6 shrink-0 place-items-center rounded-md text-foreground-subtle transition-colors hover:bg-hover hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-border-focused data-[state=open]:bg-hover data-[state=open]:text-foreground",
              triggerClassName,
            )}
          >
            <MoreHorizontal className="size-4" aria-hidden="true" />
          </button>
        </DropdownMenu.Trigger>
        <DropdownMenu.Portal>
          <DropdownMenu.Content
            align={align}
            side={side}
            sideOffset={4}
            onCloseAutoFocus={(event) => {
              if (!pendingDialog.current) return
              pendingDialog.current = false
              event.preventDefault()
            }}
            className="z-50 min-w-44 animate-vulcan-fade-in overflow-hidden rounded-lg border border-popover-border bg-menu p-1 text-foreground shadow-md [app-region:no-drag]"
          >
            <DropdownMenu.Item
              className={itemClassName}
              disabled={busy}
              onSelect={() => openDialog("rename")}
            >
              <Pencil className="size-3.5 shrink-0 text-foreground-subtle" aria-hidden="true" />
              Rename
            </DropdownMenu.Item>
            <DropdownMenu.Item
              className={itemClassName}
              onSelect={() => void useVulcanStore.getState().togglePinnedTask(task.id)}
            >
              <Pin
                className="size-3.5 shrink-0 -rotate-45 text-foreground-subtle"
                aria-hidden="true"
              />
              {pinned ? "Unpin task" : "Pin task"}
            </DropdownMenu.Item>
            <DropdownMenu.Item
              className={itemClassName}
              disabled={busy}
              onSelect={() => void runAction(() => forkTask(task.id))}
            >
              <GitFork className="size-3.5 shrink-0 text-foreground-subtle" aria-hidden="true" />
              Fork
            </DropdownMenu.Item>
            <DropdownMenu.Item
              className={itemClassName}
              disabled={busy}
              onSelect={() => void runAction(() => archiveTask(task.id))}
            >
              <Archive className="size-3.5 shrink-0 text-foreground-subtle" aria-hidden="true" />
              Archive
            </DropdownMenu.Item>
            <DropdownMenu.Separator className="-mx-1 my-1 h-px bg-border/50" />
            <DropdownMenu.Item
              className={itemClassName}
              disabled={busy}
              onSelect={() => void handleMove()}
            >
              <FolderInput
                className="size-3.5 shrink-0 text-foreground-subtle"
                aria-hidden="true"
              />
              Move to folder…
            </DropdownMenu.Item>
            <DropdownMenu.Item
              className={itemClassName}
              disabled={busy}
              onSelect={() => void handleExport()}
            >
              <Download
                className="size-3.5 shrink-0 text-foreground-subtle"
                aria-hidden="true"
              />
              Export session…
            </DropdownMenu.Item>
            <DropdownMenu.Item
              className={itemClassName}
              disabled={busy}
              onSelect={() => void handleImport()}
            >
              <Upload className="size-3.5 shrink-0 text-foreground-subtle" aria-hidden="true" />
              Import session…
            </DropdownMenu.Item>
            <DropdownMenu.Separator className="-mx-1 my-1 h-px bg-border/50" />
            <DropdownMenu.Item
              className={cn(itemClassName, "text-destructive data-[highlighted]:bg-destructive-soft")}
              disabled={busy}
              onSelect={() => openDialog("delete")}
            >
              <Trash2 className="size-3.5 shrink-0" aria-hidden="true" />
              Delete
            </DropdownMenu.Item>
          </DropdownMenu.Content>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>

      {dialog === "rename" ? (
        <RenameTaskDialog
          task={task}
          open
          onOpenChange={(open) => {
            if (!open) setDialog(null)
          }}
        />
      ) : null}
      {dialog === "delete" ? (
        <DeleteTaskDialog
          task={task}
          open
          onOpenChange={(open) => {
            if (!open) setDialog(null)
          }}
        />
      ) : null}
      {importSelection ? (
        <ImportSessionDialog
          task={task}
          open
          fileName={importSelection.fileName}
          data={importSelection.data}
          onOpenChange={(open) => {
            if (!open) {
              pendingDialog.current = false
              setImportSelection(null)
            }
          }}
        />
      ) : null}
      {notice ? (
        <ErrorNotice
          message={notice}
          onDismiss={() => {
            setNotice(null)
            useVulcanStore.getState().clearActionStatus()
          }}
        />
      ) : null}
    </>
  )
}
