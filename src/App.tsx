import { useEffect, useState } from "react"
import { ChatView } from "./features/chat/ChatView"
import { CommandPalette } from "./features/command-palette"
import { Sidebar } from "./features/layout/Sidebar"
import { TitleBar } from "./features/layout/TitleBar"
import { NeedsYouView } from "./features/needs-you"
import { SettingsView } from "./features/settings"
import { Workbench } from "./features/workbench"
import { useVulcanStore } from "./lib/store/useVulcanStore"
import { inTauri } from "./lib/tauri"

export default function App() {
  const view = useVulcanStore((state) => state.view)
  const workbenchOpen = useVulcanStore((state) => state.workbenchOpen)
  const commandOpen = useVulcanStore((state) => state.commandOpen)
  const setCommandOpen = useVulcanStore((state) => state.setCommandOpen)
  const setView = useVulcanStore((state) => state.setView)
  const toggleWorkbench = useVulcanStore((state) => state.toggleWorkbench)
  const createTask = useVulcanStore((state) => state.createTask)
  const bootstrapEngine = useVulcanStore((state) => state.bootstrapEngine)
  const setWorkbenchOpen = useVulcanStore((state) => state.setWorkbenchOpen)
  const [narrow, setNarrow] = useState(() => window.innerWidth < 1280)
  const desktop = inTauri()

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

  useEffect(() => {
    void bootstrapEngine()
  }, [bootstrapEngine])

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const mod = event.metaKey || event.ctrlKey
      if (mod && event.key.toLowerCase() === "k") {
        event.preventDefault()
        setCommandOpen(!useVulcanStore.getState().commandOpen)
      }
      if (mod && event.shiftKey && event.key.toLowerCase() === "n") {
        event.preventDefault()
        setView("needs")
      }
      if (mod && !event.shiftKey && event.key.toLowerCase() === "b") {
        event.preventDefault()
        toggleWorkbench()
      }
      if (mod && !event.shiftKey && event.key.toLowerCase() === "n" && !event.altKey) {
        event.preventDefault()
        createTask("Untitled task")
      }
      if (event.key === "Escape") {
        setCommandOpen(false)
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [createTask, setCommandOpen, setView, toggleWorkbench])

  return (
    <div className="relative flex h-screen flex-col overflow-hidden bg-background text-foreground">
      {desktop && <TitleBar />}

      <div className="relative z-10 flex min-h-0 flex-1 gap-1 p-1">
        <Sidebar />
        <main className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden rounded-xl border border-border bg-background">
          {view === "task" && <ChatView />}
          {view === "needs" && <NeedsYouView />}
          {view === "settings" && <SettingsView />}
        </main>
        {view === "task" && workbenchOpen && (
          <>
            {narrow && (
              <button
                aria-label="Close workbench"
                onClick={() => setWorkbenchOpen(false)}
                className={`fixed inset-x-0 bottom-0 z-30 bg-black/45 backdrop-blur-[2px] ${desktop ? "top-8" : "top-0"}`}
              />
            )}
            <div
              className={
                narrow
                  ? `fixed bottom-1 right-1 z-40 h-auto w-[min(480px,92vw)] overflow-hidden rounded-xl border border-border shadow-panel animate-vulcan-slide-up ${desktop ? "top-9" : "top-1"}`
                  : "h-full w-[480px] shrink-0 overflow-hidden rounded-xl border border-border"
              }
            >
              <Workbench />
            </div>
          </>
        )}
      </div>

      <CommandPalette open={commandOpen} onClose={() => setCommandOpen(false)} />
    </div>
  )
}
