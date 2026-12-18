import { useEffect, useMemo, useState } from "react"
import { Check, FileDiff, Inbox, RefreshCw, X } from "lucide-react"
import { Button } from "../../components/ui/button"
import type { DiffFile, GitCommitInfo } from "../../lib/data/types"
import type { ReviewComment } from "../../lib/db/types"
import { useVulcanStore } from "../../lib/store/useVulcanStore"
import { cn } from "../../lib/utils"
import { DiffView } from "./DiffView"
import { CommitBox } from "./changes/CommitBox"
import { CommitHistory } from "./changes/CommitHistory"
import { FileList } from "./changes/FileList"
import { OtherFileComments } from "./changes/OtherFileComments"
import { ReviewFeedback } from "./changes/ReviewFeedback"
import {
  commentsForMissingPaths,
  diffStats,
  reconcileSelection,
  selectedPathsFor,
} from "./changes/reviewHelpers"

interface ChangesPanelProps {
  files: DiffFile[]
}

const EMPTY_COMMENTS: ReviewComment[] = []
const EMPTY_COMMITS: GitCommitInfo[] = []

export function ChangesPanel({ files }: ChangesPanelProps) {
  const activeTaskId = useVulcanStore((state) => state.activeTaskId)
  const task = useVulcanStore((state) => state.tasks.find((item) => item.id === state.activeTaskId))
  const needs = useVulcanStore((state) => state.needs)
  const reviewCommentsByTask = useVulcanStore((state) => state.reviewComments)
  const commitsByTask = useVulcanStore((state) => state.commits)
  const reviewBusy = useVulcanStore((state) => state.reviewBusy)
  const actionStatus = useVulcanStore((state) => state.actionStatus)
  const actionError = useVulcanStore((state) => state.actionError)
  const refreshDiff = useVulcanStore((state) => state.refreshDiff)
  const refreshGit = useVulcanStore((state) => state.refreshGit)
  const acceptReview = useVulcanStore((state) => state.acceptReview)
  const clearActionStatus = useVulcanStore((state) => state.clearActionStatus)
  const loadReviewComments = useVulcanStore((state) => state.loadReviewComments)

  const comments = reviewCommentsByTask[activeTaskId] ?? EMPTY_COMMENTS
  const commits = commitsByTask[activeTaskId] ?? EMPTY_COMMITS

  const [selectedPath, setSelectedPath] = useState<string | null>(null)
  const [selectionState, setSelectionState] = useState<Record<string, boolean> | null>(null)
  const [refreshing, setRefreshing] = useState(false)

  useEffect(() => {
    if (!activeTaskId) return
    if (useVulcanStore.getState().reviewComments[activeTaskId] === undefined) {
      void loadReviewComments(activeTaskId)
    }
  }, [activeTaskId, loadReviewComments])

  const paths = useMemo(() => files.map((file) => file.path), [files])
  const selection = useMemo(() => reconcileSelection(selectionState, paths), [selectionState, paths])
  const selectedPaths = useMemo(() => selectedPathsFor(selection, paths), [selection, paths])
  const allSelected = files.length > 0 && selectedPaths.length === files.length
  const stats = useMemo(() => diffStats(files), [files])
  const missingFileComments = useMemo(
    () => commentsForMissingPaths(files, comments),
    [files, comments],
  )

  const active = files.find((file) => file.path === selectedPath) ?? files[0]
  const reviewNeeded =
    task?.status === "ready_for_review" ||
    needs.some((need) => need.taskId === activeTaskId && need.kind === "review")

  function toggleFile(path: string, checked: boolean) {
    setSelectionState((previous) => ({
      ...reconcileSelection(previous, paths),
      [path]: checked,
    }))
  }

  async function handleRefresh() {
    if (!activeTaskId || refreshing) return
    setRefreshing(true)
    try {
      await Promise.all([refreshDiff(activeTaskId), refreshGit()])
    } finally {
      setRefreshing(false)
    }
  }

  function dismissNotice() {
    clearActionStatus()
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <header className="shrink-0 border-b border-border px-3 py-2.5">
        <div className="flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-1">
          <div className="flex min-w-0 items-center gap-1.5">
            <FileDiff aria-hidden="true" className="size-3.5 shrink-0 text-foreground-subtlest" />
            <h2 className="min-w-0 truncate text-ui-sm font-medium uppercase tracking-wider text-foreground-subtlest">
              Changed files
            </h2>
            <span className="shrink-0 rounded-md bg-surface px-1.5 py-0.5 font-mono text-ui-sm tabular-nums text-foreground-subtle">
              {files.length}
            </span>
          </div>
          <div className="ml-auto flex shrink-0 items-center gap-1">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={!activeTaskId || refreshing || reviewBusy}
              onClick={() => void handleRefresh()}
              aria-label="Refresh changes"
              className="h-7 px-2 text-ui-sm text-foreground-subtle hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-border-focused"
            >
              <RefreshCw
                aria-hidden="true"
                className={cn("size-3.5", refreshing && "animate-spin")}
              />
              Refresh
            </Button>
            {reviewNeeded ? (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                disabled={!activeTaskId || reviewBusy}
                onClick={() => acceptReview(activeTaskId)}
                className="h-7 px-2 text-ui-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-border-focused"
              >
                <Check aria-hidden="true" className="size-3.5 text-success" />
                Accept review
              </Button>
            ) : null}
          </div>
        </div>
        <div className="mt-1.5 flex flex-wrap items-baseline gap-x-2 gap-y-0.5 text-ui-sm">
          <span className="font-mono tabular-nums text-diff-added">+{stats.additions}</span>
          <span className="font-mono tabular-nums text-diff-removed">−{stats.deletions}</span>
          <span aria-hidden="true" className="text-foreground-subtlest">
            ·
          </span>
          <span className="text-foreground-subtle">Working tree</span>
          {files.length > 0 ? (
            <>
              <span aria-hidden="true" className="text-foreground-subtlest">
                ·
              </span>
              <span className="text-foreground-subtlest">
                {selectedPaths.length} of {files.length} selected
              </span>
            </>
          ) : null}
        </div>
      </header>

      {actionError || actionStatus ? (
        <div className="shrink-0 space-y-1 border-b border-border px-3 py-2">
          {actionError ? (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-destructive/20 bg-destructive-soft px-2 py-1.5 text-ui-sm text-destructive"
            >
              <span className="min-w-0 flex-1 break-words">{actionError}</span>
              <button
                type="button"
                aria-label="Dismiss error"
                title="Dismiss"
                onClick={dismissNotice}
                className="-mr-0.5 grid size-5 shrink-0 place-items-center rounded text-destructive/80 transition-colors hover:bg-hover hover:text-destructive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-border-focused"
              >
                <X aria-hidden="true" className="size-3.5" />
              </button>
            </div>
          ) : null}
          {actionStatus ? (
            <div
              role="status"
              className="flex items-start gap-2 rounded-lg border border-border bg-surface px-2 py-1.5 text-ui-sm text-foreground-subtle"
            >
              <span className="min-w-0 flex-1 break-words">{actionStatus}</span>
              <button
                type="button"
                aria-label="Dismiss status"
                title="Dismiss"
                onClick={dismissNotice}
                className="-mr-0.5 grid size-5 shrink-0 place-items-center rounded text-foreground-subtlest transition-colors hover:bg-hover hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-border-focused"
              >
                <X aria-hidden="true" className="size-3.5" />
              </button>
            </div>
          ) : null}
        </div>
      ) : null}

      {files.length === 0 ? (
        <div className="min-h-0 flex-1 overflow-y-auto">
          <div className="flex flex-col items-center justify-center gap-2 px-6 py-10 text-center">
            <span className="flex size-9 items-center justify-center rounded-xl border border-border bg-surface text-foreground-subtlest">
              <Inbox aria-hidden="true" className="size-4" />
            </span>
            <p className="text-ui-caption text-foreground-subtle">No changes yet</p>
            <p className="max-w-xs text-ui-sm leading-relaxed text-foreground-subtlest">
              Files the agent edits will show up here with their diff.
            </p>
          </div>
          {missingFileComments.length > 0 ? (
            <OtherFileComments
              taskId={activeTaskId}
              comments={missingFileComments}
              className="border-t border-border px-3 py-2.5"
            />
          ) : null}
          {commits.length > 0 ? (
            <div className="border-t border-border px-3 py-2.5">
              <CommitHistory commits={commits} />
            </div>
          ) : null}
        </div>
      ) : (
        <>
          <FileList
            taskId={activeTaskId}
            files={files}
            activePath={active?.path}
            onSelect={setSelectedPath}
            selection={selection}
            onToggle={toggleFile}
            className="max-h-[40%] shrink-0 overflow-y-auto border-b border-border"
          />
          {active ? (
            <>
              <div className="flex min-h-0 flex-1 flex-col">
                <DiffView key={active.path} file={active} className="min-h-0 flex-1" />
              </div>
              <footer className="max-h-[45%] shrink-0 overflow-y-auto border-t border-border">
                {missingFileComments.length > 0 ? (
                  <OtherFileComments
                    taskId={activeTaskId}
                    comments={missingFileComments}
                    className="border-b border-border px-3 py-2.5"
                  />
                ) : null}
                <ReviewFeedback taskId={activeTaskId} comments={comments} />
                <CommitBox
                  taskId={activeTaskId}
                  files={files}
                  selectedPaths={selectedPaths}
                  allSelected={allSelected}
                  commits={commits}
                  className="border-b-0"
                />
              </footer>
            </>
          ) : null}
        </>
      )}
    </div>
  )
}
