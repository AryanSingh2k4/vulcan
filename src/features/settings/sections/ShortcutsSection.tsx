import { Kbd } from "../../../components/ui/kbd"
import { SettingsGroupCard } from "../SettingsControls"

interface ShortcutRow {
  command: string
  keys: string[]
  scope: "Global" | "Composer"
}

const SHORTCUTS: ShortcutRow[] = [
  { command: "Open command palette", keys: ["Ctrl", "K"], scope: "Global" },
  { command: "Toggle sidebar", keys: ["Ctrl", "B"], scope: "Global" },
  { command: "Toggle terminal", keys: ["Ctrl", "J"], scope: "Global" },
  { command: "Toggle side pane", keys: ["Ctrl", "Alt", "B"], scope: "Global" },
  { command: "New task", keys: ["Ctrl", "N"], scope: "Global" },
  { command: "Open Needs you", keys: ["Ctrl", "Shift", "N"], scope: "Global" },
  { command: "Switch model", keys: ["Ctrl", "M"], scope: "Global" },
  { command: "Show Plan", keys: ["Ctrl", "1"], scope: "Global" },
  { command: "Show Changes", keys: ["Ctrl", "2"], scope: "Global" },
  { command: "Show Terminal", keys: ["Ctrl", "3"], scope: "Global" },
  { command: "Show Browser", keys: ["Ctrl", "4"], scope: "Global" },
  { command: "Show Files", keys: ["Ctrl", "5"], scope: "Global" },
  { command: "Go back", keys: ["Ctrl", "["], scope: "Global" },
  { command: "Go forward", keys: ["Ctrl", "]"], scope: "Global" },
  { command: "Open settings", keys: ["Ctrl", ","], scope: "Global" },
  { command: "Send message", keys: ["Enter"], scope: "Composer" },
  { command: "Insert newline", keys: ["Shift", "Enter"], scope: "Composer" },
]

const ROW_GRID = "grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_80px] items-center gap-4"

export function ShortcutsSection() {
  return (
    <div className="space-y-4">
      <SettingsGroupCard>
        <div
          role="table"
          aria-label="Vulcan keyboard shortcuts"
          className="overflow-hidden rounded-xl"
        >
          <div
            role="row"
            className={`${ROW_GRID} bg-surface px-4 py-3 text-ui-sm text-foreground-subtle`}
          >
            <span role="columnheader">Command</span>
            <span role="columnheader">Binding</span>
            <span role="columnheader">Scope</span>
          </div>
          {SHORTCUTS.map((shortcut) => (
            <div
              key={shortcut.command}
              role="row"
              className={`${ROW_GRID} border-t border-border px-4 py-3`}
            >
              <span role="cell" className="min-w-0 truncate text-ui-base text-foreground">
                {shortcut.command}
              </span>
              <span role="cell" className="flex min-w-0 flex-wrap items-center gap-1">
                {shortcut.keys.map((key, index) => (
                  <span key={`${shortcut.command}:${key}`} className="flex items-center gap-1">
                    {index > 0 ? (
                      <span aria-hidden="true" className="text-ui-xs text-foreground-subtlest">
                        +
                      </span>
                    ) : null}
                    <Kbd>{key}</Kbd>
                  </span>
                ))}
              </span>
              <span role="cell" className="text-ui-sm text-foreground-subtle">
                {shortcut.scope}
              </span>
            </div>
          ))}
        </div>
      </SettingsGroupCard>
      <p className="text-ui-sm leading-6 text-foreground-subtle">
        This table is read-only. Bindings are wired into the app shell and composer, so they are
        listed here for reference rather than remapped.
      </p>
    </div>
  )
}
