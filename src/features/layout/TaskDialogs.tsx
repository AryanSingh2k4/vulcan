import * as Dialog from "@radix-ui/react-dialog"
import { FolderGit2, LoaderCircle, TriangleAlert, X } from "lucide-react"
import { useEffect, useState } from "react"
import type { FormEvent, ReactNode } from "react"
import { createPortal } from "react-dom"
import { Button } from "../../components/ui/button"
import type { Task } from "../../lib/data/types"
import { useVulcanStore } from "../../lib/store/useVulcanStore"
import { cn } from "../../lib/utils"

const fieldClassName =
  "h-9 w-full min-w-0 rounded-xl border border-input-border bg-input px-3 text-ui-base text-foreground outline-none transition-colors placeholder:text-foreground-subtlest hover:border-input-border-hover focus-visible:border-input-border-focused focus-visible:ring-2 focus-visible:ring-input-border-focused"

export function DialogShell({
  open,
  onOpenChange,
  title,
  description,
  children,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description?: ReactNode
  children: ReactNode
}) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 animate-vulcan-fade-in bg-background/75 backdrop-blur-[2px]" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-50 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 animate-vulcan-slide-up rounded-2xl border border-border-strong bg-popover p-5 text-foreground shadow-panel outline-none">
          <div className="min-w-0 space-y-1.5 pr-9">
            <Dialog.Title className="text-ui-lg font-semibold tracking-tight text-foreground">
              {title}
            </Dialog.Title>
            {description ? (
              <Dialog.Description className="text-ui-sm leading-5 text-foreground-subtle">
                {description}
              </Dialog.Description>
            ) : null}
          </div>
          <div className="mt-4">{children}</div>
          <Dialog.Close asChild>
            <button
              type="button"
              aria-label="Close dialog"
              className="absolute right-4 top-4 grid size-7 place-items-center rounded-lg text-foreground-subtle transition-colors hover:bg-hover hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-border-focused"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          </Dialog.Close>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

export function DialogError({ message }: { message: string }) {
  return (
    <p
      role="alert"
      className="rounded-lg border border-destructive/20 bg-destructive-soft px-3 py-2 text-ui-sm text-destructive"
    >
      {message}
    </p>
  )
}

export function RenameTaskDialog({
  task,
  open,
  onOpenChange,
}: {
  task: Task
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const renameTask = useVulcanStore((state) => state.renameTask)
  const [title, setTitle] = useState(task.title)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const inputId = `vulcan-rename-task-${task.id}`

  useEffect(() => {
    if (!open) return
    setTitle(task.title)
    setError(null)
    setBusy(false)
  }, [open, task.id, task.title])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    const next = title.trim()
    if (!next) {
      setError("A task title cannot be empty.")
      return
    }
    setBusy(true)
    setError(null)
    useVulcanStore.getState().clearActionStatus()
    await renameTask(task.id, next)
    const actionError = useVulcanStore.getState().actionError
    setBusy(false)
    if (actionError) {
      setError(actionError)
      return
    }
    onOpenChange(false)
  }

  return (
    <DialogShell
      open={open}
      onOpenChange={(next) => {
        if (!busy) onOpenChange(next)
      }}
      title="Rename task"
      description="Give this task a new title."
    >
      <form onSubmit={handleSubmit} className="space-y-3">
        <div className="space-y-1.5">
          <label
            htmlFor={inputId}
            className="block text-ui-sm font-medium text-foreground-subtle"
          >
            Task title
          </label>
          <input
            id={inputId}
            type="text"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            disabled={busy}
            autoFocus
            autoComplete="off"
            spellCheck={false}
            aria-invalid={Boolean(error)}
            className={fieldClassName}
          />
        </div>
        {error ? <DialogError message={error} /> : null}
        <div className="flex justify-end gap-2 pt-1">
          <Button
            type="button"
            variant="secondary"
            size="md"
            disabled={busy}
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button type="submit" variant="primary" size="md" disabled={busy}>
            {busy ? (
              <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
            ) : null}
            Save
          </Button>
        </div>
      </form>
    </DialogShell>
  )
}

export function DeleteTaskDialog({
  task,
  open,
  onOpenChange,
}: {
  task: Task
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const deleteTask = useVulcanStore((state) => state.deleteTask)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!open) return
    setError(null)
    setBusy(false)
  }, [open, task.id])

  async function handleDelete() {
    if (busy) return
    setBusy(true)
    setError(null)
    useVulcanStore.getState().clearActionStatus()
    await deleteTask(task.id)
    const actionError = useVulcanStore.getState().actionError
    setBusy(false)
    if (actionError) {
      setError(actionError)
      return
    }
    onOpenChange(false)
  }

  return (
    <DialogShell
      open={open}
      onOpenChange={(next) => {
        if (!busy) onOpenChange(next)
      }}
      title="Delete task"
      description={`Delete "${task.title}"? This deletes the engine session and its messages. This cannot be undone.`}
    >
      <div className="space-y-3">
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
            variant="danger"
            size="md"
            disabled={busy}
            onClick={() => void handleDelete()}
          >
            {busy ? (
              <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
            ) : null}
            Delete
          </Button>
        </div>
      </div>
    </DialogShell>
  )
}

export function NewWorktreeDialog({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const createWorktreeTask = useVulcanStore((state) => state.createWorktreeTask)
  const workspacePath = useVulcanStore((state) => state.workspacePath)
  const workspaces = useVulcanStore((state) => state.workspaces)
  const tasks = useVulcanStore((state) => state.tasks)
  const activeTaskId = useVulcanStore((state) => state.activeTaskId)

  const [name, setName] = useState("")
  const [branch, setBranch] = useState("")
  const [title, setTitle] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!open) return
    setName("")
    setBranch("")
    setTitle("")
    setError(null)
    setBusy(false)
  }, [open])

  const activeTask = tasks.find((task) => task.id === activeTaskId)
  const baseWorkspace =
    workspaces.find((workspace) => workspace.id === activeTask?.workspaceId) ??
    workspaces.find((workspace) => workspace.path === workspacePath) ??
    workspaces[0]
  const basePath = baseWorkspace?.path || workspacePath
  const baseName =
    baseWorkspace?.name ||
    basePath.split(/[\\/]/).filter(Boolean).pop() ||
    "No workspace open"

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    const trimmedName = name.trim()
    if (!trimmedName) {
      setError("Enter a worktree name, for example fix-auth.")
      return
    }
    setBusy(true)
    setError(null)
    useVulcanStore.getState().clearActionStatus()
    const before = useVulcanStore.getState()
    const beforeTasks = before.tasks.length
    const beforeWorkspaces = before.workspaces.length
    await createWorktreeTask({
      name: trimmedName,
      branch: branch.trim() || undefined,
      title: title.trim() || undefined,
    })
    const after = useVulcanStore.getState()
    setBusy(false)
    if (after.actionError) {
      setError(after.actionError)
      return
    }
    const created =
      after.tasks.length > beforeTasks || after.workspaces.length > beforeWorkspaces
    if (!created) {
      setError("The private engine is not connected, so the worktree was not created.")
      return
    }
    onOpenChange(false)
  }

  return (
    <DialogShell
      open={open}
      onOpenChange={(next) => {
        if (!busy) onOpenChange(next)
      }}
      title="New worktree"
      description="Create an isolated git worktree and start a task inside it."
    >
      <form onSubmit={handleSubmit} className="space-y-3">
        <div className="flex min-w-0 items-start gap-2.5 rounded-xl border border-border/60 bg-surface px-3 py-2.5">
          <FolderGit2 className="mt-0.5 size-4 shrink-0 text-foreground-subtle" aria-hidden="true" />
          <div className="min-w-0 flex-1">
            <div className="text-ui-sm font-medium text-foreground">{baseName}</div>
            <div className="truncate font-mono text-ui-xs text-foreground-subtlest" title={basePath}>
              {basePath || "No workspace folder is open"}
            </div>
          </div>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="vulcan-worktree-name"
            className="block text-ui-sm font-medium text-foreground-subtle"
          >
            Worktree name
          </label>
          <input
            id="vulcan-worktree-name"
            type="text"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="fix-auth"
            disabled={busy}
            autoFocus
            autoComplete="off"
            spellCheck={false}
            required
            aria-required="true"
            aria-invalid={Boolean(error)}
            aria-describedby="vulcan-worktree-name-hint"
            className={fieldClassName}
          />
          <p id="vulcan-worktree-name-hint" className="text-ui-xs text-foreground-subtlest">
            Required. Used for the worktree folder, for example fix-auth.
          </p>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="vulcan-worktree-branch"
            className="block text-ui-sm font-medium text-foreground-subtle"
          >
            Base branch or commit (optional)
          </label>
          <input
            id="vulcan-worktree-branch"
            type="text"
            value={branch}
            onChange={(event) => setBranch(event.target.value)}
            placeholder="master"
            disabled={busy}
            autoComplete="off"
            spellCheck={false}
            className={fieldClassName}
          />
          <p className="text-ui-xs text-foreground-subtlest">
            An existing branch or commit to start from. Leave empty for the current HEAD.
          </p>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="vulcan-worktree-title"
            className="block text-ui-sm font-medium text-foreground-subtle"
          >
            Task title (optional)
          </label>
          <input
            id="vulcan-worktree-title"
            type="text"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="Defaults to the worktree name"
            disabled={busy}
            autoComplete="off"
            spellCheck={false}
            className={fieldClassName}
          />
        </div>

        {error ? <DialogError message={error} /> : null}

        <div className="flex justify-end gap-2 pt-1">
          <Button
            type="button"
            variant="secondary"
            size="md"
            disabled={busy}
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button type="submit" variant="primary" size="md" disabled={busy}>
            {busy ? (
              <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
            ) : null}
            Create worktree
          </Button>
        </div>
      </form>
    </DialogShell>
  )
}

export function ErrorNotice({
  message,
  onDismiss,
  className,
}: {
  message: string
  onDismiss: () => void
  className?: string
}) {
  if (typeof document === "undefined") return null
  return createPortal(
    <div
      role="alert"
      className={cn(
        "fixed bottom-4 right-4 z-50 flex max-w-sm animate-vulcan-slide-up items-start gap-2 rounded-xl border border-destructive/30 bg-popover px-3 py-2.5 text-ui-sm text-foreground shadow-panel",
        className,
      )}
    >
      <TriangleAlert
        className="mt-0.5 size-4 shrink-0 text-destructive"
        aria-hidden="true"
      />
      <span className="min-w-0 flex-1 break-words">{message}</span>
      <button
        type="button"
        aria-label="Dismiss error"
        onClick={onDismiss}
        className="grid size-6 shrink-0 place-items-center rounded-md text-foreground-subtle transition-colors hover:bg-hover hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-border-focused"
      >
        <X className="size-3.5" aria-hidden="true" />
      </button>
    </div>,
    document.body,
  )
}
