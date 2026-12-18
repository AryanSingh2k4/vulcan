import * as DropdownMenu from "@radix-ui/react-dropdown-menu"
import { Archive, GitFork, MoreHorizontal, Pencil, Trash2 } from "lucide-react"
import { useRef, useState } from "react"
import type { Task } from "../../lib/data/types"
import { useVulcanStore } from "../../lib/store/useVulcanStore"
import { cn } from "../../lib/utils"
import { DeleteTaskDialog, ErrorNotice, RenameTaskDialog } from "./TaskDialogs"

const itemClassName =
  "flex min-h-8 cursor-default select-none items-center gap-2 rounded-md px-2 py-1.5 text-ui-base text-foreground outline-none data-[highlighted]:bg-menu-hover"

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
  const [dialog, setDialog] = useState<"rename" | "delete" | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const pendingDialog = useRef(false)
  const label = ariaLabel ?? `Task actions for ${task.title}`

  async function runAction(action: () => Promise<void>) {
    setNotice(null)
    useVulcanStore.getState().clearActionStatus()
    await action()
    const actionError = useVulcanStore.getState().actionError
    if (actionError && showErrorNotice) setNotice(actionError)
  }

  function openDialog(next: "rename" | "delete") {
    pendingDialog.current = true
    setDialog(next)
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
            <DropdownMenu.Item className={itemClassName} onSelect={() => openDialog("rename")}>
              <Pencil className="size-3.5 shrink-0 text-foreground-subtle" aria-hidden="true" />
              Rename
            </DropdownMenu.Item>
            <DropdownMenu.Item
              className={itemClassName}
              onSelect={() => void runAction(() => forkTask(task.id))}
            >
              <GitFork className="size-3.5 shrink-0 text-foreground-subtle" aria-hidden="true" />
              Fork
            </DropdownMenu.Item>
            <DropdownMenu.Item
              className={itemClassName}
              onSelect={() => void runAction(() => archiveTask(task.id))}
            >
              <Archive className="size-3.5 shrink-0 text-foreground-subtle" aria-hidden="true" />
              Archive
            </DropdownMenu.Item>
            <DropdownMenu.Separator className="-mx-1 my-1 h-px bg-border/50" />
            <DropdownMenu.Item
              className={cn(itemClassName, "text-destructive data-[highlighted]:bg-destructive-soft")}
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
