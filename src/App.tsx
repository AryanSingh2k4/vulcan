import { useEffect } from "react"
import { CommandPalette } from "./features/command-palette"
import { WorkspaceShell } from "./features/layout/WorkspaceShell"
import { useVulcanStore } from "./lib/store/useVulcanStore"

export default function App() {
  const commandOpen = useVulcanStore((state) => state.commandOpen)
  const setCommandOpen = useVulcanStore((state) => state.setCommandOpen)
  const setView = useVulcanStore((state) => state.setView)
  const toggleSidebar = useVulcanStore((state) => state.toggleSidebar)
  const toggleTerminal = useVulcanStore((state) => state.toggleTerminal)
  const toggleWorkbench = useVulcanStore((state) => state.toggleWorkbench)
  const createTask = useVulcanStore((state) => state.createTask)
  const bootstrapEngine = useVulcanStore((state) => state.bootstrapEngine)
  const goBack = useVulcanStore((state) => state.goBack)
  const goForward = useVulcanStore((state) => state.goForward)

  useEffect(() => {
    void bootstrapEngine()
  }, [bootstrapEngine])

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const mod = event.metaKey || event.ctrlKey
      const key = event.key.toLowerCase()

      if (mod && key === "k") {
        event.preventDefault()
        setCommandOpen(!useVulcanStore.getState().commandOpen)
        return
      }
      if (mod && key === ",") {
        event.preventDefault()
        setView("settings")
        return
      }
      if (mod && key === "b" && event.altKey) {
        event.preventDefault()
        toggleWorkbench()
        return
      }
      if (mod && key === "b") {
        event.preventDefault()
        toggleSidebar()
        return
      }
      if (mod && key === "j") {
        event.preventDefault()
        toggleTerminal()
        return
      }
      if (mod && key === "[") {
        event.preventDefault()
        goBack()
        return
      }
      if (mod && key === "]") {
        event.preventDefault()
        goForward()
        return
      }
      if (mod && event.shiftKey && key === "n") {
        event.preventDefault()
        setView("needs")
        return
      }
      if (mod && key === "n" && !event.shiftKey && !event.altKey) {
        event.preventDefault()
        createTask("Untitled task")
        return
      }
      if (event.key === "Escape") {
        setCommandOpen(false)
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [
    createTask,
    goBack,
    goForward,
    setCommandOpen,
    setView,
    toggleSidebar,
    toggleTerminal,
    toggleWorkbench,
  ])

  return (
    <div className="flex h-dvh flex-col overflow-hidden border-border bg-background-win-alt text-foreground">
      <div className="relative min-h-0 w-full flex-1">
        <WorkspaceShell />
        <CommandPalette open={commandOpen} onClose={() => setCommandOpen(false)} />
      </div>
    </div>
  )
}
