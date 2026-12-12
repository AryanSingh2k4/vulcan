import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import type { CSSProperties, KeyboardEvent, ReactNode, UIEvent } from "react"
import { AlertCircle, ChevronRight, Folder, LoaderCircle } from "lucide-react"
import { listDirectory } from "../../../lib/engine/fs"
import type { FsEntry, VcsStatusKind } from "../../../lib/engine/fs"
import type { EngineConnection } from "../../../lib/engine/types"
import { cn } from "../../../lib/utils"

const ROW_HEIGHT_PX = 28
const OVERSCAN_ROWS = 8
const ROOT_KEY = ""
const EMPTY_STATUS_MAP: ReadonlyMap<string, VcsStatusKind> = new Map()

const HIERARCHY_GUIDE_BACKGROUND =
  "repeating-linear-gradient(to right, transparent 0 calc(0.375rem - 1px), var(--color-border) calc(0.375rem - 1px) 0.375rem, transparent 0.375rem 0.75rem)"

const GIT_LETTER: Record<VcsStatusKind, string> = {
  added: "A",
  deleted: "D",
  modified: "M",
}

const GIT_LABEL: Record<VcsStatusKind, string> = {
  added: "Added",
  deleted: "Deleted",
  modified: "Modified",
}

const GIT_TEXT_CLASS: Record<VcsStatusKind, string> = {
  added: "text-git-added",
  deleted: "text-git-deleted",
  modified: "text-git-modified",
}

const GIT_DOT_CLASS: Record<VcsStatusKind, string> = {
  added: "bg-git-added",
  deleted: "bg-git-deleted",
  modified: "bg-git-modified",
}

const DIRECTORY_STATUS_PRIORITY: Record<VcsStatusKind, number> = {
  modified: 3,
  added: 2,
  deleted: 1,
}

interface TreeNode {
  /** Normalized, root-relative key used for caches and selection. */
  key: string
  /** Raw path returned by the engine, used for follow-up requests. */
  path: string
  name: string
  type: FsEntry["type"]
  parentKey: string | null
}

interface TreeRow extends TreeNode {
  depth: number
  expanded: boolean
  loading: boolean
  error: string | null
  gitStatus: VcsStatusKind | null
  changed: boolean
}

interface FileTreeProps {
  connection: EngineConnection
  directory: string
  statusByPath?: ReadonlyMap<string, VcsStatusKind>
  searchQuery?: string
  changedOnly?: boolean
  refreshToken?: number
  onOpenFile?: (path: string) => void
  onBusyChange?: (busy: boolean) => void
  className?: string
}

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

function normalizeKey(path: string): string {
  return path.replace(/\\/g, "/").replace(/^\.\/+/, "").replace(/\/+$/, "")
}

function nameOf(path: string): string {
  const normalized = path.replace(/\\/g, "/").replace(/\/+$/, "")
  const segments = normalized.split("/").filter(Boolean)
  return segments[segments.length - 1] ?? normalized
}

function hierarchyGuideStyle(depth: number): CSSProperties | null {
  if (depth <= 0) return null
  return {
    width: `calc(${depth} * 0.75rem)`,
    backgroundImage: HIERARCHY_GUIDE_BACKGROUND,
  }
}

function buildDirectoryStatusMap(
  statusByPath: ReadonlyMap<string, VcsStatusKind>,
): Map<string, VcsStatusKind> {
  const result = new Map<string, VcsStatusKind>()

  for (const [filePath, status] of statusByPath) {
    const segments = filePath.split("/").filter(Boolean)
    for (let index = 1; index < segments.length; index += 1) {
      const directoryKey = segments.slice(0, index).join("/")
      const existing = result.get(directoryKey)
      if (!existing || DIRECTORY_STATUS_PRIORITY[status] > DIRECTORY_STATUS_PRIORITY[existing]) {
        result.set(directoryKey, status)
      }
    }
  }

  return result
}

function compareNodes(left: TreeNode, right: TreeNode): number {
  if (left.type !== right.type) return left.type === "directory" ? -1 : 1
  return left.name.localeCompare(right.name, undefined, {
    numeric: true,
    sensitivity: "base",
  })
}

export function FileTree({
  connection,
  directory,
  statusByPath = EMPTY_STATUS_MAP,
  searchQuery = "",
  changedOnly = false,
  refreshToken = 0,
  onOpenFile,
  onBusyChange,
  className,
}: FileTreeProps) {
  const baseUrl = connection.baseUrl
  const password = connection.password

  const scrollRef = useRef<HTMLDivElement | null>(null)
  const versionsRef = useRef<Map<string, number>>(new Map())
  const rawPathsRef = useRef<Map<string, string>>(new Map())

  const [childrenByKey, setChildrenByKey] = useState<Map<string, TreeNode[]>>(new Map())
  const [expandedKeys, setExpandedKeys] = useState<Set<string>>(new Set())
  const [loadingKeys, setLoadingKeys] = useState<Set<string>>(new Set())
  const [errorByKey, setErrorByKey] = useState<Map<string, string>>(new Map())
  const [selectedKey, setSelectedKey] = useState<string | null>(null)
  const [viewport, setViewport] = useState({ height: 0, scrollTop: 0 })

  const loadDirectory = useCallback(
    async (key: string, rawPath: string) => {
      const version = (versionsRef.current.get(key) ?? 0) + 1
      versionsRef.current.set(key, version)

      setLoadingKeys((previous) => {
        const next = new Set(previous)
        next.add(key)
        return next
      })
      setErrorByKey((previous) => {
        if (!previous.has(key)) return previous
        const next = new Map(previous)
        next.delete(key)
        return next
      })

      try {
        const entries = await listDirectory({ baseUrl, password }, directory, rawPath)
        if (versionsRef.current.get(key) !== version) return

        const nodes = entries
          .map((entry) => {
            const childKey = normalizeKey(entry.path)
            rawPathsRef.current.set(childKey, entry.path)
            return {
              key: childKey,
              path: entry.path,
              name: nameOf(entry.path),
              type: entry.type,
              parentKey: key === ROOT_KEY ? null : key,
            } satisfies TreeNode
          })
          .filter((node) => node.key.length > 0)
          .sort(compareNodes)

        setChildrenByKey((previous) => {
          const next = new Map(previous)
          next.set(key, nodes)
          return next
        })
      } catch (error) {
        if (versionsRef.current.get(key) !== version) return
        setErrorByKey((previous) => {
          const next = new Map(previous)
          next.set(key, messageOf(error))
          return next
        })
      } finally {
        if (versionsRef.current.get(key) === version) {
          setLoadingKeys((previous) => {
            if (!previous.has(key)) return previous
            const next = new Set(previous)
            next.delete(key)
            return next
          })
        }
      }
    },
    [baseUrl, directory, password],
  )

  // A workspace/connection change starts a completely fresh tree.
  useEffect(() => {
    versionsRef.current = new Map()
    rawPathsRef.current = new Map()

    setChildrenByKey(new Map())
    setExpandedKeys(new Set())
    setLoadingKeys(new Set())
    setErrorByKey(new Map())
    setSelectedKey(null)
    setViewport((previous) => ({ ...previous, scrollTop: 0 }))
    if (scrollRef.current) scrollRef.current.scrollTop = 0

    void loadDirectory(ROOT_KEY, "")

    return () => {
      versionsRef.current = new Map()
    }
  }, [loadDirectory])

  // Refresh reloads the root and every directory the user already expanded,
  // preserving the open shape of the tree.
  const lastRefreshTokenRef = useRef(refreshToken)
  useEffect(() => {
    if (refreshToken === lastRefreshTokenRef.current) return
    lastRefreshTokenRef.current = refreshToken

    for (const [key, version] of versionsRef.current) {
      versionsRef.current.set(key, version + 1)
    }
    versionsRef.current.set(ROOT_KEY, (versionsRef.current.get(ROOT_KEY) ?? 0) + 1)

    setChildrenByKey(new Map())
    setErrorByKey(new Map())
    setLoadingKeys(new Set())

    void loadDirectory(ROOT_KEY, "")
    for (const key of expandedKeys) {
      if (key === ROOT_KEY) continue
      void loadDirectory(key, rawPathsRef.current.get(key) ?? key)
    }
  }, [expandedKeys, loadDirectory, refreshToken])

  const busy = loadingKeys.size > 0
  useEffect(() => {
    onBusyChange?.(busy)
  }, [busy, onBusyChange])

  useEffect(() => {
    const node = scrollRef.current
    if (!node) return

    const updateHeight = () => {
      setViewport((previous) =>
        previous.height === node.clientHeight ? previous : { ...previous, height: node.clientHeight },
      )
    }

    updateHeight()
    const observer = new ResizeObserver(updateHeight)
    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  const directoryStatusByKey = useMemo(() => buildDirectoryStatusMap(statusByPath), [statusByPath])

  const rows = useMemo<TreeRow[]>(() => {
    const result: TreeRow[] = []

    const visit = (parentKey: string, depth: number) => {
      const nodes = childrenByKey.get(parentKey)
      if (!nodes) return

      for (const node of nodes) {
        const isDirectory = node.type === "directory"
        const expanded = isDirectory && expandedKeys.has(node.key)
        const status = isDirectory
          ? (directoryStatusByKey.get(node.key) ?? null)
          : (statusByPath.get(node.key) ?? null)

        result.push({
          ...node,
          depth,
          expanded,
          loading: isDirectory && loadingKeys.has(node.key),
          error: isDirectory ? (errorByKey.get(node.key) ?? null) : null,
          gitStatus: status,
          changed: status !== null,
        })

        if (expanded) visit(node.key, depth + 1)
      }
    }

    visit(ROOT_KEY, 0)
    return result
  }, [childrenByKey, directoryStatusByKey, errorByKey, expandedKeys, loadingKeys, statusByPath])

  const normalizedQuery = searchQuery.trim().toLocaleLowerCase()
  const hasFilter = normalizedQuery.length > 0 || changedOnly

  const visibleRows = useMemo(() => {
    if (!hasFilter) return rows

    const rowByKey = new Map(rows.map((row) => [row.key, row]))
    const matchedKeys = new Set<string>()

    for (const row of rows) {
      const nameMatches =
        normalizedQuery.length === 0 || row.name.toLocaleLowerCase().includes(normalizedQuery)
      const changeMatches = !changedOnly || row.changed
      if (nameMatches && changeMatches) matchedKeys.add(row.key)
    }

    const includedKeys = new Set<string>()
    for (const key of matchedKeys) {
      let row = rowByKey.get(key)
      while (row) {
        includedKeys.add(row.key)
        row = row.parentKey ? rowByKey.get(row.parentKey) : undefined
      }
    }

    // A directory whose own name matches shows its whole loaded subtree.
    if (normalizedQuery.length > 0) {
      const matchedDirectories = new Set(
        [...matchedKeys].filter((key) => rowByKey.get(key)?.type === "directory"),
      )
      if (matchedDirectories.size > 0) {
        for (const row of rows) {
          let parentKey = row.parentKey
          while (parentKey) {
            if (matchedDirectories.has(parentKey)) {
              includedKeys.add(row.key)
              break
            }
            parentKey = rowByKey.get(parentKey)?.parentKey ?? null
          }
        }
      }
    }

    return rows.filter((row) => includedKeys.has(row.key))
  }, [changedOnly, hasFilter, normalizedQuery, rows])

  useEffect(() => {
    if (selectedKey === null) return
    if (visibleRows.some((row) => row.key === selectedKey)) return
    setSelectedKey(null)
  }, [selectedKey, visibleRows])

  const rootLoaded = childrenByKey.has(ROOT_KEY)
  const rootError = errorByKey.get(ROOT_KEY) ?? null

  const scrollRowIntoView = useCallback((index: number) => {
    const node = scrollRef.current
    if (!node) return

    const top = index * ROW_HEIGHT_PX
    const bottom = top + ROW_HEIGHT_PX
    if (top < node.scrollTop) node.scrollTop = top
    else if (bottom > node.scrollTop + node.clientHeight) {
      node.scrollTop = bottom - node.clientHeight
    }

    setViewport((previous) =>
      previous.scrollTop === node.scrollTop
        ? previous
        : { ...previous, scrollTop: node.scrollTop },
    )
  }, [])

  const focusRow = useCallback((key: string) => {
    requestAnimationFrame(() => {
      const node = scrollRef.current
      if (!node) return
      const candidates = node.querySelectorAll<HTMLElement>("[data-file-tree-row]")
      for (const candidate of candidates) {
        if (candidate.dataset.fileTreeRow === key) {
          candidate.focus()
          return
        }
      }
    })
  }, [])

  const selectIndex = useCallback(
    (index: number) => {
      const row = visibleRows[index]
      if (!row) return
      setSelectedKey(row.key)
      scrollRowIntoView(index)
      focusRow(row.key)
    },
    [focusRow, scrollRowIntoView, visibleRows],
  )

  const toggleDirectory = useCallback(
    (row: TreeRow) => {
      if (row.type !== "directory") return
      const key = row.key

      if (expandedKeys.has(key)) {
        setExpandedKeys((previous) => {
          if (!previous.has(key)) return previous
          const next = new Set(previous)
          next.delete(key)
          return next
        })
        return
      }

      setExpandedKeys((previous) => {
        const next = new Set(previous)
        next.add(key)
        return next
      })

      if (!childrenByKey.has(key) || errorByKey.has(key)) {
        void loadDirectory(key, row.path)
      }
    },
    [childrenByKey, errorByKey, expandedKeys, loadDirectory],
  )

  const activateRow = useCallback(
    (row: TreeRow) => {
      if (row.type === "directory") {
        toggleDirectory(row)
        return
      }
      onOpenFile?.(row.path)
    },
    [onOpenFile, toggleDirectory],
  )

  const handleRowKeyDown = useCallback(
    (event: KeyboardEvent<HTMLDivElement>, row: TreeRow, index: number) => {
      if (event.key === "Enter") {
        event.preventDefault()
        activateRow(row)
        return
      }

      if (event.key === "ArrowRight") {
        if (row.type !== "directory") return
        event.preventDefault()
        if (!row.expanded) toggleDirectory(row)
        else selectIndex(index + 1)
        return
      }

      if (event.key === "ArrowLeft") {
        if (row.type === "directory" && row.expanded) {
          event.preventDefault()
          toggleDirectory(row)
          return
        }
        if (row.parentKey) {
          event.preventDefault()
          const parentIndex = visibleRows.findIndex((candidate) => candidate.key === row.parentKey)
          if (parentIndex >= 0) selectIndex(parentIndex)
        }
        return
      }

      if (event.key === "ArrowDown") {
        event.preventDefault()
        selectIndex(index + 1)
        return
      }

      if (event.key === "ArrowUp") {
        event.preventDefault()
        selectIndex(index - 1)
      }
    },
    [activateRow, selectIndex, toggleDirectory, visibleRows],
  )

  function handleScroll(event: UIEvent<HTMLDivElement>) {
    const node = event.currentTarget
    setViewport((previous) =>
      previous.scrollTop === node.scrollTop
        ? previous
        : { ...previous, scrollTop: node.scrollTop },
    )
  }

  const totalHeight = visibleRows.length * ROW_HEIGHT_PX
  const startIndex =
    viewport.height > 0
      ? Math.max(0, Math.floor(viewport.scrollTop / ROW_HEIGHT_PX) - OVERSCAN_ROWS)
      : 0
  const endIndex =
    viewport.height > 0
      ? Math.min(
          visibleRows.length,
          Math.ceil((viewport.scrollTop + viewport.height) / ROW_HEIGHT_PX) + OVERSCAN_ROWS,
        )
      : Math.min(visibleRows.length, 40)
  const windowedRows = visibleRows.slice(startIndex, endIndex)

  const firstSelectedKey = selectedKey ?? visibleRows[0]?.key ?? null

  return (
    <div className={cn("flex h-full min-h-0 flex-col", className)}>
      <div
        ref={scrollRef}
        onScroll={handleScroll}
        role="tree"
        aria-label="Workspace files"
        className="h-full min-h-0 overflow-auto px-1 pb-2"
      >
        {rootError ? (
          <FileTreeNotice
            icon={<AlertCircle aria-hidden="true" className="size-4" />}
            textClassName="text-destructive"
            title="Could not read this folder"
            description={rootError}
          />
        ) : !rootLoaded ? (
          <FileTreeNotice
            icon={<LoaderCircle aria-hidden="true" className="size-4 animate-spin" />}
            title="Loading files"
          />
        ) : visibleRows.length === 0 ? (
          <FileTreeNotice
            icon={<Folder aria-hidden="true" className="size-4" />}
            title={hasFilter ? "No matching files" : "No files"}
          />
        ) : (
          <div className="relative w-full" style={{ height: totalHeight }}>
            {windowedRows.map((row, offset) => {
              const index = startIndex + offset
              const isDirectory = row.type === "directory"
              const guideStyle = hierarchyGuideStyle(row.depth)
              const selected = firstSelectedKey === row.key

              return (
                <div
                  key={row.key}
                  className="absolute left-0 right-0"
                  style={{
                    top: index * ROW_HEIGHT_PX,
                    height: ROW_HEIGHT_PX,
                  }}
                >
                  <div
                    role="treeitem"
                    aria-level={row.depth + 1}
                    aria-expanded={isDirectory ? row.expanded : undefined}
                    aria-selected={selected}
                    tabIndex={selected ? 0 : -1}
                    data-file-tree-row={row.key}
                    title={row.key || row.name}
                    onClick={(event) => {
                      event.currentTarget.focus()
                      setSelectedKey(row.key)
                      activateRow(row)
                    }}
                    onKeyDown={(event) => handleRowKeyDown(event, row, index)}
                    className={cn(
                      "relative flex h-7 w-full min-w-0 cursor-pointer items-center gap-1.5 rounded-lg border py-1 pr-2 text-left text-ui-base text-foreground outline-none transition-[background-color,border-color]",
                      "pl-[calc(var(--workspace-file-tree-depth)*0.75rem+0.5rem)]",
                      selected
                        ? "border-input-border-focused bg-transparent hover:bg-surface-hover"
                        : "border-transparent hover:bg-surface-hover",
                      "focus-visible:border-border-hover",
                    )}
                    style={{ "--workspace-file-tree-depth": row.depth } as CSSProperties}
                  >
                    {guideStyle ? (
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute -inset-y-px left-2.5"
                        style={guideStyle}
                      />
                    ) : null}

                    {isDirectory ? (
                      <span className="flex size-4 shrink-0 items-center justify-center text-foreground-subtle">
                        <ChevronRight
                          aria-hidden="true"
                          className={cn(
                            "size-3.5 shrink-0 text-foreground-subtlest transition-transform",
                            row.expanded && "rotate-90",
                          )}
                        />
                      </span>
                    ) : (
                      <span aria-hidden="true" className="size-4 shrink-0" />
                    )}

                    <span className="min-w-0 flex-1 truncate">{row.name}</span>

                    {row.gitStatus && !row.loading ? (
                      isDirectory ? (
                        <span
                          aria-label={GIT_LABEL[row.gitStatus]}
                          title={GIT_LABEL[row.gitStatus]}
                          className={cn(
                            "size-1.5 shrink-0 rounded-full",
                            GIT_DOT_CLASS[row.gitStatus],
                          )}
                        />
                      ) : (
                        <span
                          aria-label={GIT_LABEL[row.gitStatus]}
                          title={GIT_LABEL[row.gitStatus]}
                          className={cn(
                            "shrink-0 font-mono text-ui-base font-bold leading-none",
                            GIT_TEXT_CLASS[row.gitStatus],
                          )}
                        >
                          {GIT_LETTER[row.gitStatus]}
                        </span>
                      )
                    ) : null}

                    {row.loading ? (
                      <LoaderCircle
                        aria-hidden="true"
                        className="size-3 shrink-0 animate-spin text-foreground-subtlest"
                      />
                    ) : row.error ? (
                      <AlertCircle
                        aria-label={row.error}
                        className="size-3 shrink-0 text-warning"
                      />
                    ) : null}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}

function FileTreeNotice({
  icon,
  title,
  description,
  textClassName,
}: {
  icon: ReactNode
  title: string
  description?: string
  textClassName?: string
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center gap-2 px-4 py-10 text-center",
        textClassName,
      )}
    >
      <span className="flex size-9 items-center justify-center rounded-xl border border-border bg-surface text-foreground-subtlest">
        {icon}
      </span>
      <p className={cn("text-ui-caption text-foreground-subtle", textClassName)}>{title}</p>
      {description ? (
        <p
          className={cn(
            "max-w-full break-words text-ui-xs leading-relaxed text-foreground-subtlest",
            textClassName,
          )}
        >
          {description}
        </p>
      ) : null}
    </div>
  )
}
