import { useEffect, useMemo, useState } from "react"
import { Folder, GitCommitVertical, RefreshCw, Search, X } from "lucide-react"
import { Button } from "../../../components/ui/button"
import { gitStatus, toEngineConnection } from "../../../lib/engine/fs"
import type { VcsFileStatus, VcsStatusKind } from "../../../lib/engine/fs"
import { useVulcanStore } from "../../../lib/store/useVulcanStore"
import { cn } from "../../../lib/utils"
import { FileTree } from "./FileTree"
import { FileViewer } from "./FileViewer"

const STATUS_PRIORITY: Record<VcsStatusKind, number> = {
  modified: 3,
  added: 2,
  deleted: 1,
}

function normalizeGitPath(path: string): string {
  return path.replace(/\\/g, "/").replace(/^\.\/+/, "").replace(/\/+$/, "")
}

function buildStatusMap(
  directory: string,
  entries: VcsFileStatus[],
): Map<string, VcsStatusKind> {
  const statusByPath = new Map<string, VcsStatusKind>()
  const root = normalizeGitPath(directory)

  for (const entry of entries) {
    let file = normalizeGitPath(entry.file)
    if (root && file.startsWith(`${root}/`)) file = file.slice(root.length + 1)
    if (!file || file === root) continue

    const existing = statusByPath.get(file)
    if (!existing || STATUS_PRIORITY[entry.status] > STATUS_PRIORITY[existing]) {
      statusByPath.set(file, entry.status)
    }
  }

  return statusByPath
}

export function FilesPanel({ className }: { className?: string }) {
  const engine = useVulcanStore((state) => state.engine)
  const directory = useVulcanStore((state) => {
    const task = state.tasks.find((item) => item.id === state.activeTaskId)
    const workspace = task
      ? state.workspaces.find((item) => item.id === task.workspaceId)
      : undefined
    return task?.directory || workspace?.path || state.workspaces[0]?.path || ""
  })

  const connection = useMemo(() => toEngineConnection(engine), [engine])

  const [query, setQuery] = useState("")
  const [changedOnly, setChangedOnly] = useState(false)
  const [refreshToken, setRefreshToken] = useState(0)
  const [selectedFile, setSelectedFile] = useState<string | null>(null)
  const [treeBusy, setTreeBusy] = useState(false)
  const [gitBusy, setGitBusy] = useState(false)
  const [gitAvailable, setGitAvailable] = useState(false)
  const [statusByPath, setStatusByPath] = useState<Map<string, VcsStatusKind>>(new Map())

  useEffect(() => {
    setSelectedFile(null)
    setQuery("")
    setChangedOnly(false)
  }, [connection?.baseUrl, directory])

  useEffect(() => {
    if (!connection || !directory) {
      setStatusByPath(new Map())
      setGitAvailable(false)
      setGitBusy(false)
      return
    }

    let cancelled = false
    setGitBusy(true)

    gitStatus(connection, directory)
      .then((entries) => {
        if (cancelled) return
        setStatusByPath(buildStatusMap(directory, entries))
        setGitAvailable(true)
      })
      .catch(() => {
        if (cancelled) return
        setStatusByPath(new Map())
        setGitAvailable(false)
      })
      .finally(() => {
        if (!cancelled) setGitBusy(false)
      })

    return () => {
      cancelled = true
    }
  }, [connection, directory, refreshToken])

  useEffect(() => {
    if (!gitAvailable) setChangedOnly(false)
  }, [gitAvailable])

  const rootName =
    directory
      .replace(/\\/g, "/")
      .replace(/\/+$/, "")
      .split("/")
      .filter(Boolean)
      .pop() ?? "Workspace"

  const busy = gitBusy || treeBusy

  if (!connection) {
    return (
      <div className={cn("flex h-full min-h-0 flex-col", className)}>
        <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-2 px-6 text-center">
          <span className="flex size-9 items-center justify-center rounded-xl border border-border bg-surface text-foreground-subtlest">
            <Folder aria-hidden="true" className="size-4" />
          </span>
          <p className="text-ui-caption text-foreground-subtle">Connect the engine to browse files</p>
        </div>
      </div>
    )
  }

  if (!directory) {
    return (
      <div className={cn("flex h-full min-h-0 flex-col", className)}>
        <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-2 px-6 text-center">
          <span className="flex size-9 items-center justify-center rounded-xl border border-border bg-surface text-foreground-subtlest">
            <Folder aria-hidden="true" className="size-4" />
          </span>
          <p className="text-ui-caption text-foreground-subtle">No workspace is open</p>
        </div>
      </div>
    )
  }

  return (
    <div className={cn("flex h-full min-h-0 flex-col", className)}>
      <div className={cn("flex min-h-0 flex-1 flex-col", selectedFile ? "hidden" : undefined)}>
        <div className="shrink-0 px-2 pt-2">
          <div className="relative">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-2 top-1/2 size-3.5 -translate-y-1/2 text-foreground-subtlest"
            />
            <input
              type="text"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search files"
              aria-label="Search files"
              autoComplete="off"
              spellCheck={false}
              className="h-7 w-full rounded-lg border border-border bg-background pl-7 pr-7 text-ui-base text-foreground outline-none placeholder:text-foreground-subtlest focus:border-border-strong"
            />
            {query.length > 0 ? (
              <button
                type="button"
                aria-label="Clear search"
                title="Clear search"
                onClick={() => setQuery("")}
                className="absolute right-1 top-1/2 grid size-5 -translate-y-1/2 place-items-center rounded text-foreground-subtlest hover:bg-surface-hover hover:text-foreground"
              >
                <X aria-hidden="true" className="size-3" />
              </button>
            ) : null}
          </div>
        </div>

        <div className="flex h-8 shrink-0 items-center gap-1 px-2">
          <Folder aria-hidden="true" className="size-3.5 shrink-0 text-foreground-subtlest" />
          <h3
            title={directory}
            className="min-w-0 flex-1 truncate text-ui-sm font-medium text-foreground-subtle"
          >
            {rootName}
          </h3>

          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-pressed={changedOnly}
            aria-label={changedOnly ? "Show all files" : "Show changed files only"}
            title={
              gitAvailable
                ? changedOnly
                  ? "Show all files"
                  : "Show changed files only"
                : "Git status unavailable"
            }
            disabled={!gitAvailable}
            onClick={() => setChangedOnly((current) => !current)}
            className={cn(
              "text-foreground-subtle hover:bg-surface-hover hover:text-foreground",
              changedOnly && "bg-selected text-foreground",
            )}
          >
            <GitCommitVertical aria-hidden="true" className="size-3.5" />
          </Button>

          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label="Refresh files"
            aria-busy={busy}
            title="Refresh files"
            onClick={() => setRefreshToken((current) => current + 1)}
            className="text-foreground-subtle hover:bg-surface-hover hover:text-foreground"
          >
            <RefreshCw
              aria-hidden="true"
              className={cn("size-3.5", busy && "animate-spin")}
            />
          </Button>
        </div>

        <FileTree
          connection={connection}
          directory={directory}
          statusByPath={statusByPath}
          searchQuery={query}
          changedOnly={changedOnly}
          refreshToken={refreshToken}
          onOpenFile={setSelectedFile}
          onBusyChange={setTreeBusy}
          className="min-h-0 flex-1"
        />
      </div>

      {selectedFile ? (
        <FileViewer
          connection={connection}
          directory={directory}
          path={selectedFile}
          onClose={() => setSelectedFile(null)}
          className="min-h-0 flex-1"
        />
      ) : null}
    </div>
  )
}
