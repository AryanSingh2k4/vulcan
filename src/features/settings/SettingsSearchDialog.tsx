import { useMemo, useRef, useState } from "react"
import { Search, X } from "lucide-react"
import { Kbd } from "../../components/ui/kbd"
import {
  SETTINGS_NAV_GROUPS,
  type SettingsSectionDefinition,
  type SettingsSectionId,
} from "./settingsNav"

export function SettingsSearchDialog({
  open,
  onClose,
  onSelect,
}: {
  open: boolean
  onClose: () => void
  onSelect: (id: SettingsSectionId) => void
}) {
  if (!open) return null
  return <SearchDialog onClose={onClose} onSelect={onSelect} />
}

function matchesSection(section: SettingsSectionDefinition, query: string): boolean {
  if (!query) return true
  const haystack = `${section.label} ${section.description} ${section.keywords ?? ""}`.toLowerCase()
  return haystack.includes(query.toLowerCase())
}

function SearchDialog({
  onClose,
  onSelect,
}: {
  onClose: () => void
  onSelect: (id: SettingsSectionId) => void
}) {
  const [query, setQuery] = useState("")
  const inputRef = useRef<HTMLInputElement>(null)

  const groups = useMemo(
    () =>
      SETTINGS_NAV_GROUPS.map((group) => ({
        ...group,
        sections: group.sections.filter((section) => matchesSection(section, query.trim())),
      })).filter((group) => group.sections.length > 0),
    [query],
  )

  const count = groups.reduce((total, group) => total + group.sections.length, 0)

  return (
    <div
      className="fixed inset-0 z-50 flex animate-vulcan-fade-in items-start justify-center bg-background/75 px-4 pt-[12vh] backdrop-blur-[2px]"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          event.preventDefault()
          onClose()
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Search settings"
        className="w-full max-w-[620px] animate-vulcan-slide-up overflow-hidden rounded-2xl border border-border-strong bg-popover shadow-panel transition-colors focus-within:border-brand/40"
      >
        <div className="border-b border-border p-2">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-foreground-subtle"
              aria-hidden="true"
            />
            <input
              ref={inputRef}
              type="text"
              value={query}
              autoFocus
              onChange={(event) => setQuery(event.currentTarget.value)}
              onKeyDown={(event) => {
                if (event.key !== "Enter") return
                const first = groups[0]?.sections[0]
                if (!first) return
                event.preventDefault()
                onSelect(first.id)
                onClose()
              }}
              aria-label="Search settings"
              autoComplete="off"
              spellCheck={false}
              placeholder="Search settings…"
              className="h-9 w-full min-w-0 rounded-xl border border-input-border bg-input pl-9 pr-9 text-ui-base text-foreground transition-colors placeholder:text-foreground-subtlest hover:border-input-border-hover focus-visible:border-input-border-focused focus-visible:ring-1 focus-visible:ring-input-border-focused"
            />
            {query ? (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => {
                  setQuery("")
                  inputRef.current?.focus()
                }}
                className="absolute right-1 top-1/2 grid size-7 -translate-y-1/2 place-items-center rounded-lg text-foreground-subtle hover:bg-surface-hover hover:text-foreground focus-visible:ring-2 focus-visible:ring-input-border-focused"
              >
                <X className="size-3.5" aria-hidden="true" />
              </button>
            ) : null}
          </div>
        </div>

        <div className="max-h-[min(60vh,26rem)] overflow-y-auto p-2">
          {count === 0 ? (
            <div className="px-4 py-10 text-center">
              <p className="text-ui-sm text-foreground-subtle">No settings found</p>
              <p className="mt-1 text-ui-xs text-foreground-subtlest">
                Try “theme”, “model”, “mcp”, “automations”, or “worktrees”.
              </p>
            </div>
          ) : (
            groups.map((group) => (
              <div key={group.id} role="group" aria-label={group.label}>
                <div className="px-2 pb-1 pt-2.5 text-ui-xs font-medium text-foreground-subtlest">
                  {group.label}
                </div>
                {group.sections.map((section) => {
                  const Icon = section.icon
                  return (
                    <button
                      key={section.id}
                      type="button"
                      onClick={() => {
                        onSelect(section.id)
                        onClose()
                      }}
                      className="flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left text-foreground-subtle transition-colors hover:bg-surface-hover focus-visible:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-input-border-focused"
                    >
                      <span className="flex size-7 shrink-0 items-center justify-center rounded-md border border-border bg-surface text-foreground-subtle">
                        <Icon className="size-4" aria-hidden="true" />
                      </span>
                      <span className="min-w-0 flex-1 truncate text-ui-base">{section.label}</span>
                      <span className="max-w-[45%] truncate text-ui-xs text-foreground-subtlest">
                        {section.description}
                      </span>
                    </button>
                  )
                })}
              </div>
            ))
          )}
        </div>

        <div className="flex items-center justify-between gap-4 border-t border-border px-4 py-2.5 text-ui-xs text-foreground-subtlest">
          <span>
            {count} {count === 1 ? "setting" : "settings"}
          </span>
          <span className="flex items-center gap-3">
            <span className="flex items-center gap-1">
              <Kbd>Esc</Kbd>
              <span>Close</span>
            </span>
            <span className="flex items-center gap-1">
              <Kbd>Enter</Kbd>
              <span>Select first</span>
            </span>
          </span>
        </div>
      </div>
    </div>
  )
}
