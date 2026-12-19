import type { KeyboardEvent } from "react"
import { useEffect, useRef, useState } from "react"
import type { LucideIcon } from "lucide-react"
import {
  Activity,
  AlarmClock,
  ArrowDown,
  ArrowUp,
  BarChart3,
  Blocks,
  Bot,
  Cable,
  CornerDownLeft,
  Cpu,
  Folder,
  FolderGit2,
  Folders,
  GitCompareArrows,
  Globe2,
  Inbox,
  Info,
  Keyboard,
  KeyRound,
  ListTree,
  Lock,
  Package,
  Palette,
  PanelLeft,
  PanelRight,
  Plus,
  Search,
  Settings,
  Settings2,
  ShieldCheck,
  SquareTerminal,
  Terminal,
  WandSparkles,
  X,
} from "lucide-react"
import { Kbd } from "../../components/ui/kbd"
import { useVulcanStore } from "../../lib/store/useVulcanStore"
import { cn } from "../../lib/utils"
import { openSettingsSection } from "../layout/settingsLink"

interface Command {
  id: string
  label: string
  group: string
  hint?: string
  icon: LucideIcon
  keywords?: string
  detail?: string
  run: () => void
}

interface CommandPaletteProps {
  open: boolean
  onClose: () => void
}

const optionId = (id: string) => `vulcan-command-${id}`

export function CommandPalette({ open, onClose }: CommandPaletteProps) {
  if (!open) return null
  return <PaletteDialog onClose={onClose} />
}

function PaletteDialog({ onClose }: { onClose: () => void }) {
  const setView = useVulcanStore((state) => state.setView)
  const setWorkbenchTab = useVulcanStore((state) => state.setWorkbenchTab)
  const toggleWorkbench = useVulcanStore((state) => state.toggleWorkbench)
  const toggleSidebar = useVulcanStore((state) => state.toggleSidebar)
  const toggleTerminal = useVulcanStore((state) => state.toggleTerminal)
  const createTask = useVulcanStore((state) => state.createTask)
  const setModel = useVulcanStore((state) => state.setModel)
  const model = useVulcanStore((state) => state.model)
  const models = useVulcanStore((state) => state.models)

  const inputRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const [query, setQuery] = useState("")
  const [activeIndex, setActiveIndex] = useState(0)

  const modelIndex = models.findIndex((option) => option.id === model)
  const nextModel = models.length > 1 ? models[(modelIndex + 1) % models.length] : null

  const commands: Command[] = [
    {
      id: "new-task",
      label: "New task",
      group: "Actions",
      hint: "Ctrl+N",
      icon: Plus,
      keywords: "create start new workspace untitled agent",
      run: () => createTask("Untitled task"),
    },
    {
      id: "needs",
      label: "Open Needs you",
      group: "Actions",
      hint: "Ctrl+Shift+N",
      icon: Inbox,
      keywords: "inbox approvals attention review questions failed stalled",
      run: () => setView("needs"),
    },
    {
      id: "toggle-sidebar",
      label: "Toggle sidebar",
      group: "Workbench",
      hint: "Ctrl+B",
      icon: PanelLeft,
      keywords: "sidebar hide show collapse expand",
      run: toggleSidebar,
    },
    {
      id: "toggle-workbench",
      label: "Toggle workbench",
      group: "Workbench",
      hint: "Ctrl+Alt+B",
      icon: PanelRight,
      keywords: "sidebar panel hide show collapse expand",
      run: toggleWorkbench,
    },
    {
      id: "toggle-terminal",
      label: "Toggle terminal",
      group: "Workbench",
      hint: "Ctrl+J",
      icon: SquareTerminal,
      keywords: "terminal shell console toggle hide show",
      run: toggleTerminal,
    },
    {
      id: "plan",
      label: "Show Plan",
      group: "Workbench",
      hint: "Ctrl+1",
      icon: ListTree,
      keywords: "steps roadmap progress plan",
      run: () => setWorkbenchTab("plan"),
    },
    {
      id: "changes",
      label: "Show Changes",
      group: "Workbench",
      hint: "Ctrl+2",
      icon: GitCompareArrows,
      keywords: "diff patch files changes",
      run: () => setWorkbenchTab("changes"),
    },
    {
      id: "jobs",
      label: "Show Jobs",
      group: "Workbench",
      icon: Activity,
      keywords: "jobs background shell subagent running cancel output",
      run: () => setWorkbenchTab("jobs"),
    },
    {
      id: "terminal",
      label: "Show Terminal",
      group: "Workbench",
      hint: "Ctrl+3",
      icon: SquareTerminal,
      keywords: "shell console command output terminal",
      run: () => setWorkbenchTab("terminal"),
    },
    {
      id: "browser",
      label: "Show Browser",
      group: "Workbench",
      hint: "Ctrl+4",
      icon: Globe2,
      keywords: "browser web url preview site",
      run: () => setWorkbenchTab("browser"),
    },
    {
      id: "files",
      label: "Show Files",
      group: "Workbench",
      hint: "Ctrl+5",
      icon: Folder,
      keywords: "files tree workspace browse",
      run: () => setWorkbenchTab("files"),
    },
    {
      id: "settings-general",
      label: "Open General",
      group: "Settings",
      icon: Settings2,
      detail: "Settings",
      keywords: "settings general language display terminal shell engine server",
      run: () => openSettingsSection("general"),
    },
    {
      id: "settings-appearance",
      label: "Open Appearance",
      group: "Settings",
      icon: Palette,
      detail: "Settings",
      keywords: "settings appearance theme font typography",
      run: () => openSettingsSection("appearance"),
    },
    {
      id: "settings-models",
      label: "Open Model settings",
      group: "Settings",
      icon: Package,
      detail: "Settings",
      keywords: "settings model choose default engine",
      run: () => openSettingsSection("models"),
    },
    {
      id: "settings-providers",
      label: "Open Providers",
      group: "Settings",
      icon: KeyRound,
      detail: "Settings",
      keywords: "settings providers credentials api key oauth integrations connect",
      run: () => openSettingsSection("providers"),
    },
    {
      id: "settings-browser",
      label: "Open Browser Use",
      group: "Settings",
      icon: Globe2,
      detail: "Settings",
      keywords: "settings browser playwright mcp automation agent browser",
      run: () => openSettingsSection("browser"),
    },
    {
      id: "settings-shortcuts",
      label: "Open Keyboard Shortcuts",
      group: "Settings",
      icon: Keyboard,
      detail: "Settings",
      keywords: "settings keyboard shortcuts hotkeys bindings",
      run: () => openSettingsSection("shortcuts"),
    },
    {
      id: "settings-subagents",
      label: "Open Subagents",
      group: "Settings",
      icon: Bot,
      detail: "Settings",
      keywords: "settings subagents agents delegation model permissions",
      run: () => openSettingsSection("subagents"),
    },
    {
      id: "settings-permissions",
      label: "Open Permissions",
      group: "Settings",
      icon: ShieldCheck,
      detail: "Settings",
      keywords: "settings permissions approvals allow deny saved rules",
      run: () => openSettingsSection("permissions"),
    },
    {
      id: "settings-plugins",
      label: "Open Plugins",
      group: "Settings",
      icon: Blocks,
      detail: "Settings",
      keywords: "settings plugins extensions engine",
      run: () => openSettingsSection("plugins"),
    },
    {
      id: "settings-mcp",
      label: "Open MCP servers",
      group: "Settings",
      icon: Cable,
      detail: "Settings",
      keywords: "settings mcp servers tools model context protocol",
      run: () => openSettingsSection("mcp"),
    },
    {
      id: "settings-skills",
      label: "Open Skills",
      group: "Settings",
      icon: WandSparkles,
      detail: "Settings",
      keywords: "settings skills abilities instructions",
      run: () => openSettingsSection("skills"),
    },
    {
      id: "settings-commands",
      label: "Open Commands",
      group: "Settings",
      icon: Terminal,
      detail: "Settings",
      keywords: "settings commands slash prompts",
      run: () => openSettingsSection("commands"),
    },
    {
      id: "settings-automations",
      label: "Open Automations",
      group: "Settings",
      icon: AlarmClock,
      detail: "Settings",
      keywords: "settings automations schedule cron recurring",
      run: () => openSettingsSection("automations"),
    },
    {
      id: "settings-websearch",
      label: "Open Web search",
      group: "Settings",
      icon: Search,
      detail: "Settings",
      keywords: "settings web search provider query test",
      run: () => openSettingsSection("websearch"),
    },
    {
      id: "settings-secrets",
      label: "Open Secrets",
      group: "Settings",
      icon: Lock,
      detail: "Settings",
      keywords: "settings secrets environment variables env project global",
      run: () => openSettingsSection("secrets"),
    },
    {
      id: "settings-usage",
      label: "Open Usage stats",
      group: "Settings",
      icon: BarChart3,
      detail: "Settings",
      keywords: "settings usage stats tokens cost sessions limits",
      run: () => openSettingsSection("usage"),
    },
    {
      id: "settings-projects",
      label: "Open Projects",
      group: "Settings",
      icon: Folders,
      detail: "Settings",
      keywords: "settings projects folders workspace",
      run: () => openSettingsSection("projects"),
    },
    {
      id: "settings-worktrees",
      label: "Open Worktrees",
      group: "Settings",
      icon: FolderGit2,
      detail: "Settings",
      keywords: "settings worktrees git branch",
      run: () => openSettingsSection("worktrees"),
    },
    {
      id: "settings-about",
      label: "Open About",
      group: "Settings",
      icon: Info,
      detail: "Settings",
      keywords: "settings about version credits privacy engine base",
      run: () => openSettingsSection("about"),
    },
    ...(nextModel
      ? [
          {
            id: "switch-model",
            label: "Switch model",
            group: "System",
            hint: "Ctrl+M",
            icon: Cpu,
            detail: `Next: ${nextModel.label}`,
            keywords: `model switch cycle ${model} ${nextModel.label} ${nextModel.provider}`,
            run: () => setModel(nextModel.id),
          } satisfies Command,
        ]
      : []),
    {
      id: "settings",
      label: "Settings",
      group: "System",
      hint: "Ctrl+,",
      icon: Settings,
      keywords: "preferences config appearance engine providers permissions about",
      run: () => setView("settings"),
    },
    {
      id: "close",
      label: "Close",
      group: "System",
      hint: "Esc",
      icon: X,
      keywords: "dismiss exit close palette",
      run: onClose,
    },
  ]

  const needle = query.trim().toLowerCase()
  const filtered = needle
    ? commands.filter((command) =>
        [command.label, command.group, command.keywords ?? "", command.detail ?? ""]
          .join(" ")
          .toLowerCase()
          .includes(needle),
      )
    : commands

  const groups: Array<{ name: string; items: Array<{ command: Command; index: number }> }> = []
  filtered.forEach((command, index) => {
    const last = groups[groups.length - 1]
    if (last && last.name === command.group) {
      last.items.push({ command, index })
    } else {
      groups.push({ name: command.group, items: [{ command, index }] })
    }
  })

  const boundedIndex = filtered.length > 0 ? Math.min(activeIndex, filtered.length - 1) : 0
  const activeCommand = filtered[boundedIndex]

  const runCommand = (command: Command) => {
    command.run()
    if (command.id !== "close") onClose()
  }

  useEffect(() => {
    inputRef.current?.focus()
  }, [])

  useEffect(() => {
    const node = listRef.current?.querySelector<HTMLElement>(
      `[data-index="${boundedIndex}"]`,
    )
    node?.scrollIntoView({ block: "nearest" })
  }, [boundedIndex, query])

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape") {
      event.preventDefault()
      event.stopPropagation()
      onClose()
      return
    }

    if (event.key === "ArrowDown") {
      event.preventDefault()
      if (filtered.length > 0) {
        setActiveIndex((boundedIndex + 1) % filtered.length)
      }
      return
    }

    if (event.key === "ArrowUp") {
      event.preventDefault()
      if (filtered.length > 0) {
        setActiveIndex((boundedIndex - 1 + filtered.length) % filtered.length)
      }
      return
    }

    if (event.key === "Home") {
      event.preventDefault()
      setActiveIndex(0)
      return
    }

    if (event.key === "End") {
      event.preventDefault()
      setActiveIndex(Math.max(0, filtered.length - 1))
      return
    }

    if (event.key === "Enter") {
      event.preventDefault()
      if (activeCommand) {
        event.stopPropagation()
        runCommand(activeCommand)
      }
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex animate-vulcan-fade-in items-start justify-center bg-background/75 px-4 pt-[12vh] backdrop-blur-[2px]"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
      onKeyDown={handleKeyDown}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Command palette"
        className="w-full max-w-[620px] animate-vulcan-slide-up overflow-hidden rounded-2xl border border-border-strong bg-popover shadow-panel transition-colors focus-within:border-brand/40"
      >
        <div className="flex h-14 items-center gap-3 border-b border-border px-4">
          <Search className="size-4 shrink-0 text-foreground-subtlest" aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value)
              setActiveIndex(0)
            }}
            role="combobox"
            aria-label="Search commands"
            aria-expanded="true"
            aria-controls="vulcan-command-list"
            aria-autocomplete="list"
            aria-haspopup="listbox"
            aria-activedescendant={activeCommand ? optionId(activeCommand.id) : undefined}
            autoComplete="off"
            spellCheck={false}
            placeholder="Type a command or search…"
            className="h-full min-w-0 flex-1 bg-transparent text-ui-base text-foreground caret-brand outline-none placeholder:text-foreground-subtlest focus-visible:outline-none"
          />
          <Kbd>Esc</Kbd>
        </div>

        <div
          ref={listRef}
          id="vulcan-command-list"
          role="listbox"
          aria-label="Commands"
          className="max-h-[min(60vh,26rem)] overflow-y-auto p-2"
        >
          {groups.length === 0 ? (
            <div className="px-4 py-10 text-center">
              <p className="text-ui-sm text-foreground-subtle">No commands found</p>
              <p className="mt-1 text-ui-xs text-foreground-subtlest">
                Try “new task”, “changes”, or “settings”.
              </p>
            </div>
          ) : (
            groups.map((group) => (
              <div key={group.name} role="group" aria-label={group.name}>
                <div className="px-2 pb-1 pt-2.5 text-ui-2xs font-medium uppercase tracking-[0.14em] text-foreground-subtlest">
                  {group.name}
                </div>
                {group.items.map(({ command, index }) => {
                  const active = index === boundedIndex
                  const Icon = command.icon
                  return (
                    <div
                      key={command.id}
                      id={optionId(command.id)}
                      role="option"
                      aria-selected={active}
                      data-index={index}
                      onMouseMove={() => setActiveIndex(index)}
                      onMouseDown={(event) => event.preventDefault()}
                      onClick={() => runCommand(command)}
                      className={cn(
                        "flex cursor-pointer select-none items-center gap-3 rounded-lg px-2.5 py-2 transition-colors",
                        active
                          ? "bg-surface-active text-foreground"
                          : "text-foreground-subtle hover:bg-surface-hover",
                      )}
                    >
                      <span
                        className={cn(
                          "flex size-7 shrink-0 items-center justify-center rounded-md border bg-surface",
                          active
                            ? "border-brand/30 text-accent"
                            : "border-border text-foreground-subtle",
                        )}
                      >
                        <Icon className="size-4" aria-hidden="true" />
                      </span>
                      <span className="min-w-0 flex-1 truncate text-ui-base">{command.label}</span>
                      {command.detail ? (
                        <span className="max-w-[45%] truncate text-ui-xs text-foreground-subtlest">
                          {command.detail}
                        </span>
                      ) : null}
                      {command.hint ? <Kbd className="shrink-0">{command.hint}</Kbd> : null}
                    </div>
                  )
                })}
              </div>
            ))
          )}
        </div>

        <div className="flex items-center justify-between gap-4 border-t border-border px-4 py-2.5 text-ui-xs text-foreground-subtlest">
          <span>
            {filtered.length} {filtered.length === 1 ? "command" : "commands"}
          </span>
          <span className="flex items-center gap-3">
            <span className="flex items-center gap-1">
              <Kbd>
                <ArrowUp className="size-3" aria-hidden="true" />
                <span className="sr-only">Up</span>
              </Kbd>
              <Kbd>
                <ArrowDown className="size-3" aria-hidden="true" />
                <span className="sr-only">Down</span>
              </Kbd>
              <span className="ml-1">navigate</span>
            </span>
            <span className="flex items-center gap-1">
              <Kbd>
                <CornerDownLeft className="size-3" aria-hidden="true" />
                <span className="sr-only">Enter</span>
              </Kbd>
              <span className="ml-1">run</span>
            </span>
          </span>
        </div>
      </div>
    </div>
  )
}
