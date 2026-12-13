import { useEffect, useState } from "react"
import { Group, Panel, Separator } from "react-resizable-panels"
import { useVulcanStore } from "../../lib/store/useVulcanStore"
import { cn } from "../../lib/utils"
import { ChatView } from "../chat/ChatView"
import { NeedsYouView } from "../needs-you"
import { SettingsView } from "../settings"
import { Workbench } from "../workbench"
import { TerminalView } from "../workbench/terminal/TerminalView"
import { Sidebar } from "./Sidebar"
import { TopOverlay } from "./TopOverlay"
import { WorkspaceHeader } from "./WorkspaceHeader"

const verticalHandle = cn(
  "group/handle relative z-10 flex w-1 shrink-0 touch-none items-center justify-center bg-transparent outline-none [app-region:no-drag]",
  "after:pointer-events-none after:absolute after:w-0.5 after:rounded-full after:bg-resize-handle after:opacity-0 after:transition-opacity after:content-['']",
  "after:inset-y-[var(--workspace-resize-handle-inset)]",
  "hover:after:opacity-100 focus-visible:after:opacity-100 data-[separator=active]:after:opacity-100 data-[separator=hover]:after:opacity-100",
)

const horizontalHandle = cn(
  "group/handle relative z-10 flex h-1 w-full shrink-0 touch-none items-center justify-center bg-transparent outline-none [app-region:no-drag]",
  "after:pointer-events-none after:absolute after:h-0.5 after:rounded-full after:bg-resize-handle after:opacity-0 after:transition-opacity after:content-['']",
  "after:inset-x-[var(--workspace-resize-handle-inset)]",
  "hover:after:opacity-100 focus-visible:after:opacity-100 data-[separator=active]:after:opacity-100 data-[separator=hover]:after:opacity-100",
)

export function WorkspaceShell() {
  const view = useVulcanStore((state) => state.view)
  const sidebarOpen = useVulcanStore((state) => state.sidebarOpen)
  const workbenchOpen = useVulcanStore((state) => state.workbenchOpen)
  const terminalOpen = useVulcanStore((state) => state.terminalOpen)
  const setWorkbenchOpen = useVulcanStore((state) => state.setWorkbenchOpen)
  const activeTaskId = useVulcanStore((state) => state.activeTaskId)
  const tasks = useVulcanStore((state) => state.tasks)
  const [narrow, setNarrow] = useState(() => window.innerWidth < 1280)

  const task = tasks.find((item) => item.id === activeTaskId) ?? tasks[0]

  useEffect(() => {
    function onResize() {
      setNarrow(window.innerWidth < 1280)
    }
    window.addEventListener("resize", onResize)
    return () => window.removeEventListener("resize", onResize)
  }, [])

  useEffect(() => {
    if (narrow) setWorkbenchOpen(false)
  }, [narrow, setWorkbenchOpen])

  const showSidePane = view === "task" && workbenchOpen

  return (
    <div className="relative flex h-full min-h-0 w-full overflow-hidden bg-background-win-alt text-foreground">
      <Group orientation="horizontal" className="h-full w-full">
        {sidebarOpen ? (
          <Panel
            id="sidebar"
            defaultSize="264px"
            minSize="264px"
            maxSize="50%"
            className="min-h-0 overflow-hidden"
          >
            <Sidebar />
          </Panel>
        ) : null}

        {sidebarOpen ? <Separator className={verticalHandle} /> : null}

        <Panel id="content" minSize="320px" className="flex min-h-0 flex-col pr-1.5 pb-1.5">
          <div className="h-1.5 w-full shrink-0" />

          <div className="relative flex min-h-0 flex-1">
            <Group orientation="horizontal" className="min-h-0 flex-1">
              <Panel id="conversation-column" minSize="360px" className="min-h-0 min-w-0">
                <Group orientation="vertical" className="h-full min-h-0">
                  <Panel id="conversation" minSize="35%" className="min-h-0 min-w-0">
                    <section className="relative flex h-full min-h-0 flex-col overflow-hidden rounded-md border-[0.5px] border-border bg-background shadow-xs">
                      {view === "task" ? <WorkspaceHeader task={task} /> : null}
                      <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden">
                        {view === "task" ? <ChatView /> : null}
                        {view === "needs" ? <NeedsYouView /> : null}
                        {view === "settings" ? <SettingsView /> : null}
                      </div>
                    </section>
                  </Panel>

                  {terminalOpen ? (
                    <>
                      <Separator className={horizontalHandle} />
                      <Panel
                        id="terminal"
                        defaultSize="30%"
                        minSize="140px"
                        maxSize="50%"
                        className="min-h-0"
                      >
                        <TerminalFrame />
                      </Panel>
                    </>
                  ) : null}
                </Group>
              </Panel>

              {showSidePane ? (
                <>
                  <Separator className={verticalHandle} />
                  <Panel
                    id="side-pane"
                    defaultSize={narrow ? "45%" : "480px"}
                    minSize="240px"
                    maxSize="70%"
                    className="min-h-0 min-w-0"
                  >
                    <aside className="relative h-full min-h-0 overflow-hidden rounded-md border-[0.5px] border-border bg-sidebar shadow-xs">
                      <Workbench />
                    </aside>
                  </Panel>
                </>
              ) : null}
            </Group>
          </div>
        </Panel>
      </Group>

      <TopOverlay />
    </div>
  )
}

function TerminalFrame() {
  const setTerminalOpen = useVulcanStore((state) => state.setTerminalOpen)
  const task = useVulcanStore((state) =>
    state.tasks.find((item) => item.id === state.activeTaskId),
  )
  const workspaces = useVulcanStore((state) => state.workspaces)
  const workspacePath = useVulcanStore((state) => state.workspacePath)
  const cwd =
    task?.directory?.trim() ||
    workspaces.find((item) => item.id === task?.workspaceId)?.path ||
    workspacePath ||
    ""

  return (
    <section className="relative flex h-full min-h-0 flex-col overflow-hidden rounded-md border-[0.5px] border-border bg-background shadow-xs">
      <div className="flex h-9 shrink-0 items-center gap-1 border-b border-border/50 px-2">
        <span className="px-1.5 text-ui-base font-medium text-foreground">Terminal</span>
        <span className="min-w-0 truncate text-ui-base text-foreground-subtle">
          {cwd || "No workspace"}
        </span>
        <button
          type="button"
          aria-label="Close terminal"
          onClick={() => setTerminalOpen(false)}
          className="ml-auto grid size-6 shrink-0 place-items-center rounded-md text-foreground-subtle hover:bg-hover hover:text-foreground"
        >
          <svg viewBox="0 0 16 16" className="size-3.5" aria-hidden="true">
            <path
              d="M4 4l8 8M12 4l-8 8"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
          </svg>
        </button>
      </div>
      <div className="min-h-0 flex-1">
        <TerminalView cwd={cwd} />
      </div>
    </section>
  )
}
