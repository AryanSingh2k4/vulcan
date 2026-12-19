import { Check, GitBranch, LoaderCircle, Plus, RefreshCw, Search } from "lucide-react"
import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react"
import type { FormEvent } from "react"
import { createPortal } from "react-dom"
import { Button } from "../../components/ui/button"
import type { Task, Workspace } from "../../lib/data/types"
import {
  getVcsBase,
  getVcsInfo,
  initVcs,
  listVcsBranches,
  type EngineVcsBase,
  type EngineVcsInfo,
} from "../../lib/engine/extras"
import { gitCheckoutBranch, gitCreateBranch } from "../../lib/engine/git"
import { useEngineEvents } from "../../lib/engine/useEngineEvents"
import { getLiveClient, useVulcanStore } from "../../lib/store/useVulcanStore"
import { cn } from "../../lib/utils"
import {
  baseBranchOptions,
  defaultBaseBranch,
  filterBranches,
  validateBranchName,
} from "./branchHelpers"

const PANEL_WIDTH = 320

type Busy =
  | { kind: "switch"; branch: string }
  | { kind: "create" }
  | { kind: "init" }
  | null

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

function ErrorBanner({ message }: { message: string }) {
  return (
    <p
      role="alert"
      className="mb-2 break-words rounded-md border border-destructive/20 bg-destructive-soft px-2 py-1.5 text-ui-sm text-destructive"
    >
      {message}
    </p>
  )
}

export function BranchSwitcher({
  task,
  workspace,
}: {
  task?: Task
  workspace?: Workspace
}) {
  const workspacePath = useVulcanStore((state) => state.workspacePath)
  const engineConnected = useVulcanStore((state) => state.engine.connected)
  const engineError = useVulcanStore((state) => state.engineError)

  const directory = (
    task?.directory?.trim() ||
    workspace?.path?.trim() ||
    workspacePath.trim() ||
    ""
  ).trim()

  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState("")
  const [info, setInfo] = useState<EngineVcsInfo | null>(null)
  const [branches, setBranches] = useState<string[]>([])
  const [base, setBase] = useState<EngineVcsBase | null>(null)
  const [loading, setLoading] = useState(false)
  const [loaded, setLoaded] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [createName, setCreateName] = useState("")
  const [createFrom, setCreateFrom] = useState<string | null>(null)
  const [createError, setCreateError] = useState<string | null>(null)
  const [busy, setBusy] = useState<Busy>(null)
  const [position, setPosition] = useState({ top: 0, left: 0, width: PANEL_WIDTH })

  const rootRef = useRef<HTMLDivElement | null>(null)
  const triggerRef = useRef<HTMLButtonElement | null>(null)
  const panelRef = useRef<HTMLDivElement | null>(null)
  const searchRef = useRef<HTMLInputElement | null>(null)
  const nameRef = useRef<HTMLInputElement | null>(null)
  const requestRef = useRef(0)

  const panelId = useId()
  const nameId = useId()
  const baseId = useId()

  const engineAvailable = engineConnected && Boolean(getLiveClient())
  const currentBranch = info?.branch?.current?.trim() || workspace?.branch?.trim() || ""
  const defaultBranch = info?.branch?.default?.trim() || ""
  const provider = info?.provider?.trim() || ""
  const dirty = Boolean(workspace?.dirty)

  const branchChoices = useMemo(() => {
    const result: string[] = []
    const seen = new Set<string>()
    for (const candidate of [...branches, currentBranch]) {
      const value = candidate.trim()
      if (!value || seen.has(value)) continue
      seen.add(value)
      result.push(value)
    }
    return result
  }, [branches, currentBranch])

  const filteredBranches = useMemo(
    () => filterBranches(branchChoices, query),
    [branchChoices, query],
  )

  const createOptions = useMemo(
    () => baseBranchOptions(branches, currentBranch || undefined, base?.name),
    [branches, currentBranch, base?.name],
  )

  const defaultBase = useMemo(
    () => defaultBaseBranch(branches, currentBranch || undefined, base?.name),
    [branches, currentBranch, base?.name],
  )

  const hasRepository = Boolean(currentBranch || defaultBranch || branches.length > 0)
  const headLabel = currentBranch || base?.name || ""

  const reload = useCallback(async () => {
    const request = ++requestRef.current
    if (!engineConnected || !directory) {
      setInfo(null)
      setBranches([])
      setBase(null)
      setLoading(false)
      setLoaded(true)
      setLoadError(null)
      return
    }
    const client = getLiveClient()
    if (!client) {
      setInfo(null)
      setBranches([])
      setBase(null)
      setLoading(false)
      setLoaded(true)
      setLoadError(null)
      return
    }
    setLoading(true)
    setLoadError(null)
    const [infoResult, branchesResult, baseResult] = await Promise.allSettled([
      getVcsInfo(client, directory),
      listVcsBranches(client, directory),
      getVcsBase(client, directory),
    ])
    if (request !== requestRef.current) return
    const errors: string[] = []
    if (infoResult.status === "fulfilled") setInfo(infoResult.value)
    else errors.push(messageOf(infoResult.reason))
    if (branchesResult.status === "fulfilled") setBranches(branchesResult.value)
    else errors.push(messageOf(branchesResult.reason))
    if (baseResult.status === "fulfilled") setBase(baseResult.value)
    else errors.push(messageOf(baseResult.reason))
    setLoadError(errors.length > 0 ? Array.from(new Set(errors)).join(" · ") : null)
    setLoading(false)
    setLoaded(true)
  }, [directory, engineConnected])

  // Reset loaded repository data when the target folder changes.
  useEffect(() => {
    setInfo(null)
    setBranches([])
    setBase(null)
    setLoaded(false)
    setLoadError(null)
    setActionError(null)
    setCreateError(null)
  }, [directory])

  // Cancel in-flight loads on unmount.
  useEffect(
    () => () => {
      requestRef.current += 1
    },
    [],
  )

  useEffect(() => {
    if (!open) return
    void reload()
  }, [open, reload])

  useEngineEvents(() => {
    if (!open || busy) return
    void reload()
  }, ["vcs.branch.updated"])

  const updatePosition = useCallback(() => {
    if (typeof window === "undefined") return
    const rect = triggerRef.current?.getBoundingClientRect()
    if (!rect) return
    const width = Math.min(PANEL_WIDTH, Math.max(200, window.innerWidth - 16))
    const left = Math.max(8, Math.min(rect.left, window.innerWidth - width - 8))
    setPosition({ top: rect.bottom + 4, left, width })
  }, [])

  useLayoutEffect(() => {
    if (!open) return
    updatePosition()
    window.addEventListener("resize", updatePosition)
    window.addEventListener("scroll", updatePosition, true)
    return () => {
      window.removeEventListener("resize", updatePosition)
      window.removeEventListener("scroll", updatePosition, true)
    }
  }, [open, updatePosition])

  useEffect(() => {
    if (!open) return
    function handlePointerDown(event: MouseEvent) {
      const target = event.target as Node | null
      if (!target) return
      if (rootRef.current?.contains(target) || panelRef.current?.contains(target)) return
      setOpen(false)
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape") return
      event.preventDefault()
      event.stopPropagation()
      setOpen(false)
      triggerRef.current?.focus()
    }
    document.addEventListener("mousedown", handlePointerDown, true)
    document.addEventListener("keydown", handleKeyDown)
    return () => {
      document.removeEventListener("mousedown", handlePointerDown, true)
      document.removeEventListener("keydown", handleKeyDown)
    }
  }, [open])

  useEffect(() => {
    if (!open) return
    if (engineAvailable) searchRef.current?.focus()
    else panelRef.current?.focus()
  }, [open, engineAvailable])

  function openPanel() {
    setQuery("")
    setActionError(null)
    setCreateName("")
    setCreateFrom(null)
    setCreateError(null)
    setOpen(true)
  }

  function closePanel() {
    setOpen(false)
  }

  function handleTriggerClick() {
    if (open) closePanel()
    else openPanel()
  }

  async function refreshAfterMutation(nextBranch?: string) {
    if (nextBranch) {
      setInfo((prev) => ({
        ...(prev ?? {}),
        branch: { ...(prev?.branch ?? {}), current: nextBranch },
      }))
    }
    const store = useVulcanStore.getState()
    await Promise.allSettled([store.refreshGit(), store.refreshSettings()])
    await reload()
  }

  async function handleSwitch(branch: string) {
    if (!directory || busy || branch === currentBranch) return
    setBusy({ kind: "switch", branch })
    setActionError(null)
    try {
      const result = await gitCheckoutBranch(directory, branch)
      await refreshAfterMutation(result?.branch || branch)
    } catch (error) {
      setActionError(messageOf(error))
    } finally {
      setBusy(null)
    }
  }

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!directory || busy) return
    const validation = validateBranchName(createName)
    if (validation) {
      setCreateError(validation)
      nameRef.current?.focus()
      return
    }
    const name = createName.trim()
    setCreateError(null)
    setActionError(null)
    setBusy({ kind: "create" })
    try {
      const from = (createFrom ?? defaultBase) || undefined
      const result = await gitCreateBranch(directory, name, from)
      await refreshAfterMutation(result?.branch || name)
      setCreateName("")
      setCreateFrom(null)
    } catch (error) {
      setCreateError(messageOf(error))
    } finally {
      setBusy(null)
    }
  }

  async function handleInit() {
    const client = getLiveClient()
    if (!engineConnected || !client || !directory || busy) return
    setBusy({ kind: "init" })
    setActionError(null)
    try {
      await initVcs(client, directory)
      const store = useVulcanStore.getState()
      await Promise.allSettled([store.refreshGit(), store.refreshSettings()])
      await reload()
    } catch (error) {
      setActionError(messageOf(error))
    } finally {
      setBusy(null)
    }
  }

  if (!directory) return null

  const displayBranch = currentBranch
  const chipLabel = displayBranch || "No branch"
  const triggerTitle = displayBranch
    ? `${displayBranch}${dirty ? " · uncommitted changes" : ""}`
    : "No branch · manage Git"

  const panel =
    open && typeof document !== "undefined"
      ? createPortal(
          <div
            id={panelId}
            ref={panelRef}
            role="dialog"
            aria-label="Branch switcher"
            tabIndex={-1}
            style={{ top: position.top, left: position.left, width: position.width }}
            className="fixed z-50 max-h-[calc(100vh-4rem)] animate-vulcan-fade-in overflow-y-auto rounded-lg border border-popover-border bg-menu p-2 text-foreground shadow-md outline-none [app-region:no-drag]"
          >
            <div className="flex items-center justify-between gap-2 px-1 pb-1.5">
              <span className="flex items-center gap-1.5 text-ui-sm font-medium text-foreground">
                <GitBranch className="size-3.5 shrink-0 text-foreground-subtle" aria-hidden="true" />
                Branches
              </span>
              <button
                type="button"
                aria-label="Refresh branches"
                title="Refresh branches"
                disabled={!engineAvailable || loading || busy !== null}
                onClick={() => void reload()}
                className="grid size-6 shrink-0 place-items-center rounded-md text-foreground-subtle transition-colors hover:bg-hover hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-border-focused disabled:pointer-events-none disabled:opacity-40"
              >
                <RefreshCw
                  className={cn("size-3.5", loading && "animate-spin")}
                  aria-hidden="true"
                />
              </button>
            </div>

            {!engineAvailable ? (
              <div className="space-y-2 px-1 py-1">
                <p className="text-ui-sm text-foreground-subtle">
                  Engine is not connected. Branch data and switching are unavailable.
                </p>
                {engineError ? (
                  <p className="break-words text-ui-xs text-foreground-subtlest">{engineError}</p>
                ) : null}
                {!displayBranch ? (
                  <div className="space-y-1.5">
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      disabled
                      aria-label="Initialize Git repository"
                      title="Connect to the engine to initialize Git"
                      className="w-full"
                    >
                      <GitBranch className="size-3.5" aria-hidden="true" />
                      Initialize Git repository
                    </Button>
                    <p className="text-ui-xs text-foreground-subtlest">
                      Connect to the desktop engine to initialize Git in this folder.
                    </p>
                  </div>
                ) : null}
              </div>
            ) : (
              <>
                {actionError ? <ErrorBanner message={actionError} /> : null}
                {loadError ? <ErrorBanner message={loadError} /> : null}

                <dl className="grid grid-cols-[auto_minmax(0,1fr)] items-baseline gap-x-3 gap-y-1 rounded-md border border-border/50 px-2 py-1.5 text-ui-sm">
                  <dt className="text-foreground-subtlest">Provider</dt>
                  <dd className="truncate text-foreground" title={provider || undefined}>
                    {provider || (loaded ? "Not detected" : "Loading…")}
                  </dd>
                  <dt className="text-foreground-subtlest">Current</dt>
                  <dd
                    className="truncate font-mono text-foreground"
                    title={currentBranch || undefined}
                  >
                    {currentBranch || (loaded ? "None" : "Loading…")}
                  </dd>
                  <dt className="text-foreground-subtlest">Default</dt>
                  <dd
                    className="truncate font-mono text-foreground"
                    title={defaultBranch || undefined}
                  >
                    {defaultBranch || (loaded ? "None" : "Loading…")}
                  </dd>
                  <dt className="text-foreground-subtlest">Base</dt>
                  <dd
                    className="truncate text-foreground"
                    title={base ? `${base.name} · ${base.ref}` : undefined}
                  >
                    {base
                      ? `${base.name} (${base.source})`
                      : loaded
                        ? "None"
                        : "Loading…"}
                  </dd>
                </dl>

                {loading && !loaded ? (
                  <div className="flex items-center gap-2 px-1 py-3 text-ui-sm text-foreground-subtle">
                    <LoaderCircle className="size-3.5 animate-spin" aria-hidden="true" />
                    Loading branches…
                  </div>
                ) : !hasRepository && loadError ? (
                  <p className="px-1 py-2 text-ui-sm text-foreground-subtle">
                    Repository status is unknown because the engine request failed.
                  </p>
                ) : loaded && !hasRepository ? (
                  <div className="space-y-2 px-1 py-1">
                    <p className="text-ui-sm text-foreground-subtle">
                      No Git repository detected in this folder.
                    </p>
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      disabled={!directory || !engineAvailable || loading || busy !== null}
                      aria-label="Initialize Git repository"
                      aria-busy={busy?.kind === "init"}
                      onClick={() => void handleInit()}
                      className="w-full"
                    >
                      {busy?.kind === "init" ? (
                        <LoaderCircle className="size-3.5 animate-spin" aria-hidden="true" />
                      ) : (
                        <GitBranch className="size-3.5" aria-hidden="true" />
                      )}
                      {busy?.kind === "init" ? "Initializing…" : "Initialize Git repository"}
                    </Button>
                    {busy?.kind === "init" ? (
                      <p role="status" className="text-ui-xs text-foreground-subtlest">
                        Initializing Git in this folder…
                      </p>
                    ) : null}
                  </div>
                ) : (
                  <>
                    <div className="relative mt-2">
                      <Search
                        className="pointer-events-none absolute left-2 top-1/2 size-3.5 -translate-y-1/2 text-foreground-subtlest"
                        aria-hidden="true"
                      />
                      <input
                        ref={searchRef}
                        type="search"
                        value={query}
                        onChange={(event) => setQuery(event.target.value)}
                        placeholder="Filter branches"
                        aria-label="Filter branches"
                        spellCheck={false}
                        autoComplete="off"
                        className="h-7 w-full rounded-md border border-border bg-transparent pl-7 pr-2 text-ui-sm text-foreground outline-none transition-colors placeholder:text-foreground-subtlest focus-visible:border-input-border-focused focus-visible:ring-2 focus-visible:ring-input-border-focused"
                      />
                    </div>

                    <div
                      role="group"
                      aria-label="Branches"
                      className="mt-1.5 max-h-52 overflow-y-auto"
                    >
                      {filteredBranches.length === 0 ? (
                        <div className="px-2 py-3 text-ui-sm text-foreground-subtle">
                          {branchChoices.length === 0 || !query.trim()
                            ? "No branches available."
                            : `No branches match "${query.trim()}".`}
                        </div>
                      ) : (
                        filteredBranches.map((branch) => {
                          const isCurrent = branch === currentBranch
                          const switching = busy?.kind === "switch" && busy.branch === branch
                          return (
                            <button
                              key={branch}
                              type="button"
                              title={branch}
                              aria-label={
                                isCurrent
                                  ? `Current branch ${branch}`
                                  : `Switch to branch ${branch}`
                              }
                              aria-current={isCurrent ? "true" : undefined}
                              aria-busy={switching || undefined}
                              disabled={busy !== null}
                              onClick={() => void handleSwitch(branch)}
                              className={cn(
                                "flex min-h-8 w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-ui-base text-foreground outline-none transition-colors hover:bg-menu-hover focus-visible:bg-menu-hover focus-visible:ring-2 focus-visible:ring-input-border-focused disabled:cursor-not-allowed disabled:opacity-50",
                                isCurrent && "bg-selected/60",
                              )}
                            >
                              <span className="min-w-0 flex-1 truncate font-mono text-ui-sm">
                                {branch}
                              </span>
                              {switching ? (
                                <LoaderCircle
                                  className="size-3.5 shrink-0 animate-spin text-foreground-subtle"
                                  aria-hidden="true"
                                />
                              ) : isCurrent ? (
                                <Check
                                  className="size-3.5 shrink-0 text-foreground-subtle"
                                  aria-hidden="true"
                                />
                              ) : null}
                            </button>
                          )
                        })
                      )}
                    </div>

                    <div className="mt-2 border-t border-border/50 pt-2">
                      <div className="flex items-center gap-1.5 px-1 pb-1.5 text-ui-sm font-medium text-foreground">
                        <Plus className="size-3.5 shrink-0 text-foreground-subtle" aria-hidden="true" />
                        Create branch
                      </div>
                      <form onSubmit={(event) => void handleCreate(event)} className="space-y-2 px-1">
                        <div>
                          <label htmlFor={nameId} className="sr-only">
                            New branch name
                          </label>
                          <input
                            ref={nameRef}
                            id={nameId}
                            value={createName}
                            onChange={(event) => {
                              setCreateName(event.target.value)
                              if (createError) setCreateError(null)
                            }}
                            placeholder="New branch name"
                            aria-label="New branch name"
                            aria-invalid={createError ? true : undefined}
                            spellCheck={false}
                            autoComplete="off"
                            disabled={busy !== null}
                            className={cn(
                              "h-7 w-full rounded-md border border-border bg-transparent px-2 font-mono text-ui-sm text-foreground outline-none transition-colors placeholder:font-sans placeholder:text-foreground-subtlest focus-visible:border-input-border-focused focus-visible:ring-2 focus-visible:ring-input-border-focused disabled:opacity-50",
                              createError && "border-destructive",
                            )}
                          />
                          {createError ? (
                            <p role="alert" className="mt-1 break-words text-ui-xs text-destructive">
                              {createError}
                            </p>
                          ) : null}
                        </div>
                        <div className="flex items-center gap-2">
                          <label
                            htmlFor={baseId}
                            className="shrink-0 text-ui-sm text-foreground-subtle"
                          >
                            Base
                          </label>
                          <select
                            id={baseId}
                            value={createFrom ?? defaultBase}
                            onChange={(event) => setCreateFrom(event.target.value)}
                            disabled={busy !== null}
                            className="h-7 min-w-0 flex-1 rounded-md border border-border bg-transparent px-2 text-ui-sm text-foreground outline-none transition-colors focus-visible:border-input-border-focused focus-visible:ring-2 focus-visible:ring-input-border-focused disabled:opacity-50"
                          >
                            <option value="">
                              Current HEAD{headLabel ? ` (${headLabel})` : ""}
                            </option>
                            {createOptions.map((branch) => (
                              <option key={branch} value={branch}>
                                {branch}
                              </option>
                            ))}
                          </select>
                        </div>
                        <Button
                          type="submit"
                          variant="secondary"
                          size="sm"
                          disabled={busy !== null}
                          aria-label="Create branch"
                          aria-busy={busy?.kind === "create"}
                          className="w-full"
                        >
                          {busy?.kind === "create" ? (
                            <LoaderCircle className="size-3.5 animate-spin" aria-hidden="true" />
                          ) : (
                            <Plus className="size-3.5" aria-hidden="true" />
                          )}
                          Create branch
                        </Button>
                      </form>
                    </div>
                  </>
                )}
              </>
            )}
          </div>,
          document.body,
        )
      : null

  return (
    <>
      <span className="h-3 w-px shrink-0 bg-border" aria-hidden="true" />
      <div ref={rootRef} className="relative flex min-w-0 shrink items-center">
        <button
          ref={triggerRef}
          type="button"
          aria-haspopup="dialog"
          aria-expanded={open}
          aria-controls={open ? panelId : undefined}
          aria-label={
            displayBranch
              ? `Switch branch · current ${displayBranch}${dirty ? ", uncommitted changes" : ""}`
              : "Branch switcher · no branch"
          }
          title={triggerTitle}
          onClick={handleTriggerClick}
          className={cn(
            "flex min-w-0 shrink items-center gap-1 truncate rounded-md px-1.5 py-0.5 text-ui-sm text-foreground-subtle transition-colors hover:bg-hover hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-border-focused",
            open && "bg-hover text-foreground",
          )}
        >
          <GitBranch className="size-3.5 shrink-0 text-foreground-subtlest" aria-hidden="true" />
          <span className={cn("max-w-48 truncate font-mono", !displayBranch && "font-sans")}>
            {chipLabel}
          </span>
          {dirty ? (
            <span
              role="img"
              aria-label="Uncommitted changes"
              title="Uncommitted changes"
              className="size-1.5 shrink-0 rounded-full bg-warning"
            />
          ) : null}
        </button>
        {panel}
      </div>
    </>
  )
}
