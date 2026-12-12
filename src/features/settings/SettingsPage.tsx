import { useEffect, useRef, useState } from "react"
import { ArrowLeft, ChevronRight, Search } from "lucide-react"
import { Button } from "../../components/ui/button"
import { useVulcanStore } from "../../lib/store/useVulcanStore"
import { cn } from "../../lib/utils"
import { SettingsSearchDialog } from "./SettingsSearchDialog"
import {
  findSettingsGroup,
  SETTINGS_NAV_GROUPS,
  type SettingsSectionDefinition,
  type SettingsSectionId,
} from "./settingsNav"
import { AppearanceSection } from "./sections/AppearanceSection"
import { GeneralSection } from "./sections/GeneralSection"
import { ModelSettingsSection } from "./sections/ModelSettingsSection"
import { PlaceholderSection } from "./sections/PlaceholderSection"
import { ShortcutsSection } from "./sections/ShortcutsSection"
import { SubagentsSection } from "./sections/SubagentsSection"
import { UsageSection } from "./sections/UsageSection"

const NAV_ITEM_CLASSNAME =
  "flex h-8 w-full items-center gap-2 rounded-xl px-2.5 text-left text-ui-base transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-border-focused max-lg:mx-auto max-lg:size-10 max-lg:justify-center max-lg:px-0"

function renderSection(section: SettingsSectionDefinition) {
  switch (section.id) {
    case "general":
      return <GeneralSection />
    case "appearance":
      return <AppearanceSection />
    case "models":
      return <ModelSettingsSection />
    case "shortcuts":
      return <ShortcutsSection />
    case "subagents":
      return <SubagentsSection />
    case "usage":
      return <UsageSection />
    default:
      return <PlaceholderSection section={section} />
  }
}

export function SettingsPage() {
  const setView = useVulcanStore((state) => state.setView)
  const [activeId, setActiveId] = useState<SettingsSectionId>("general")
  const [searchOpen, setSearchOpen] = useState(false)
  const mainRef = useRef<HTMLElement | null>(null)

  const activeSection =
    SETTINGS_NAV_GROUPS.flatMap((group) => group.sections).find(
      (section) => section.id === activeId,
    ) ?? SETTINGS_NAV_GROUPS[0].sections[0]
  const activeGroup = findSettingsGroup(activeSection.groupId)

  useEffect(() => {
    mainRef.current?.scrollTo({ top: 0 })
  }, [activeId])

  return (
    <div className="grid h-full min-h-0 grid-cols-[68px_minmax(0,1fr)] lg:grid-cols-[268px_minmax(0,1fr)]">
      <aside className="min-w-0">
        <div className="flex h-full flex-col">
          <div className="h-12 shrink-0 [app-region:drag]" />

          <div className="px-2 pb-3 pt-3">
            <Button
              type="button"
              variant="ghost"
              size="md"
              aria-label="Back to workspace"
              onClick={() => setView("task")}
              className="mx-1 w-[calc(100%-0.5rem)] justify-start gap-2 rounded-xl bg-surface px-1.5 text-foreground-subtle hover:bg-surface-hover hover:text-foreground focus-visible:ring-2 focus-visible:ring-input-border-focused max-lg:mx-auto max-lg:size-10 max-lg:justify-center max-lg:px-0"
            >
              <ArrowLeft className="size-4" aria-hidden="true" />
              <span className="max-lg:sr-only">Back to workspace</span>
            </Button>
          </div>

          <div className="px-3 pb-3 max-lg:flex max-lg:justify-center max-lg:px-1">
            <Button
              type="button"
              variant="outline"
              size="md"
              aria-label="Search settings"
              onClick={() => setSearchOpen(true)}
              className="w-full justify-start gap-2 rounded-xl px-1.5 text-foreground-subtle focus-visible:ring-2 focus-visible:ring-input-border-focused max-lg:size-10 max-lg:justify-center max-lg:px-0"
            >
              <Search className="size-4 shrink-0" aria-hidden="true" />
              <span className="truncate max-lg:sr-only">Search settings</span>
            </Button>
          </div>

          <nav
            aria-label="Settings navigation"
            className="flex-1 overflow-y-auto px-2 pb-3"
          >
            <div className="space-y-4">
              {SETTINGS_NAV_GROUPS.map((group) => (
                <div
                  key={group.id}
                  role="group"
                  aria-labelledby={`settings-group-${group.id}`}
                  className="space-y-1"
                >
                  <div
                    id={`settings-group-${group.id}`}
                    className="px-2.5 pb-1 text-ui-sm font-medium text-foreground-subtle max-lg:sr-only"
                  >
                    {group.label}
                  </div>
                  {group.sections.map((section) => {
                    const Icon = section.icon
                    const active = section.id === activeId
                    return (
                      <button
                        key={section.id}
                        type="button"
                        aria-current={active ? "page" : undefined}
                        aria-label={section.label}
                        onClick={() => setActiveId(section.id)}
                        className={cn(
                          NAV_ITEM_CLASSNAME,
                          active
                            ? "bg-selected text-foreground"
                            : "text-foreground-subtle hover:bg-surface-hover hover:text-foreground",
                        )}
                      >
                        <span className="flex size-4 shrink-0 items-center justify-center">
                          <Icon className="size-4" aria-hidden="true" />
                        </span>
                        <span className="min-w-0 flex-1 truncate max-lg:sr-only">
                          {section.label}
                        </span>
                      </button>
                    )
                  })}
                </div>
              ))}
            </div>
          </nav>
        </div>
      </aside>

      <section className="flex min-h-0 min-w-0 flex-col">
        <div className="flex h-12 shrink-0 [app-region:drag]">
          <nav
            aria-label="Settings breadcrumb"
            className="flex h-full min-w-0 items-center overflow-hidden px-2.5 lg:px-8"
          >
            <ol className="flex min-w-0 items-center gap-0 text-ui-base">
              <li className="flex min-w-0 items-center">
                <span className="truncate px-2 text-foreground-subtle">Settings</span>
              </li>
              <li className="flex min-w-0 items-center">
                <ChevronRight
                  aria-hidden="true"
                  className="size-3.5 shrink-0 text-foreground-subtlest"
                />
                <span className="truncate px-2 text-foreground">{activeGroup.label}</span>
              </li>
            </ol>
          </nav>
        </div>

        <main
          ref={mainRef}
          className="min-h-0 flex-1 overflow-y-auto [scrollbar-gutter:stable]"
        >
          <div className="mx-auto flex w-full max-w-4xl flex-col gap-8 px-4 pb-8 pt-0 lg:px-8 lg:pb-10">
            <header className="min-w-0 space-y-2">
              <h2 className="text-ui-settings-title font-semibold tracking-tight text-foreground lg:text-ui-settings-title-lg">
                {activeSection.label}
              </h2>
              <p className="max-w-2xl text-ui-base leading-6 text-foreground-subtle">
                {activeSection.description}
              </p>
            </header>

            <div className="min-w-0">{renderSection(activeSection)}</div>
          </div>
        </main>
      </section>

      <SettingsSearchDialog
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        onSelect={setActiveId}
      />
    </div>
  )
}
