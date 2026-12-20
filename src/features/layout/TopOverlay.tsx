import {
  ArrowLeft,
  ArrowRight,
  MessageCirclePlus,
  PanelLeftClose,
  PanelLeftOpen,
} from "lucide-react"
import { VulcanMark } from "../../components/brand/VulcanMark"
import { useVulcanStore } from "../../lib/store/useVulcanStore"
import { cn } from "../../lib/utils"

const iconButton =
  "grid size-7 shrink-0 place-items-center rounded-lg text-foreground transition-colors [app-region:no-drag] hover:bg-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-border-focused disabled:pointer-events-none disabled:opacity-40"

/**
 * Desktop top overlay: absolute, left-aligned, 56px tall, exactly as wide as
 * the sidebar when it is open. Holds the brand/sidebar toggle, task
 * back/forward, and the hidden-sidebar "New task" action.
 */
export function TopOverlay() {
  const sidebarOpen = useVulcanStore((state) => state.sidebarOpen)
  const toggleSidebar = useVulcanStore((state) => state.toggleSidebar)
  const canGoBack = useVulcanStore((state) => state.historyIndex > 0)
  const canGoForward = useVulcanStore((state) =>
    state.historyIndex < state.history.length - 1,
  )
  const goBack = useVulcanStore((state) => state.goBack)
  const goForward = useVulcanStore((state) => state.goForward)
  const createTask = useVulcanStore((state) => state.createTask)

  return (
    <div
      style={sidebarOpen ? { width: "var(--workspace-sidebar-width)" } : undefined}
      className="pointer-events-none absolute left-0 top-1.5 z-20 flex h-14 w-fit"
    >
      <div className="pointer-events-auto ml-px flex h-12 items-center gap-1 pl-3 [app-region:no-drag]">
        <button
          type="button"
          aria-label={sidebarOpen ? "Hide sidebar" : "Show sidebar"}
          title={`${sidebarOpen ? "Hide" : "Show"} sidebar · Ctrl+B`}
          onClick={toggleSidebar}
          className={cn(iconButton, "group relative overflow-hidden")}
        >
          <span
            aria-hidden="true"
            className="flex size-6 items-center justify-center rounded-md bg-panel text-foreground ring-1 ring-border transition-opacity duration-150 group-hover:opacity-0 group-focus-visible:opacity-0"
          >
            <VulcanMark size="sm" className="size-4" />
          </span>
          {sidebarOpen ? (
            <PanelLeftClose
              aria-hidden="true"
              className="absolute inset-0 m-auto size-4 opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100"
            />
          ) : (
            <PanelLeftOpen
              aria-hidden="true"
              className="absolute inset-0 m-auto size-4 opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100"
            />
          )}
        </button>

        <button
          type="button"
          aria-label="Go back"
          title="Go back · Ctrl+["
          disabled={!canGoBack}
          onClick={goBack}
          className={iconButton}
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          aria-label="Go forward"
          title="Go forward · Ctrl+]"
          disabled={!canGoForward}
          onClick={goForward}
          className={iconButton}
        >
          <ArrowRight className="size-4" aria-hidden="true" />
        </button>

        <div
          aria-hidden={sidebarOpen}
          className={cn(
            "inline-flex overflow-hidden transition-opacity duration-300 ease-out",
            sidebarOpen ? "pointer-events-none w-0 opacity-0" : "w-7 opacity-100",
          )}
        >
          <button
            type="button"
            aria-label="New task"
            title="New task · Ctrl+N"
            tabIndex={sidebarOpen ? -1 : 0}
            onClick={() => createTask("Untitled task")}
            className={iconButton}
          >
            <MessageCirclePlus className="size-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  )
}
