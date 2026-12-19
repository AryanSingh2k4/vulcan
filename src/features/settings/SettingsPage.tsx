import { useEffect, useRef, useState } from "react"
import { ArrowLeft, Search } from "lucide-react"
import { Button } from "../../components/ui/button"
import { useVulcanStore } from "../../lib/store/useVulcanStore"
import { cn } from "../../lib/utils"
import { SettingsSearchDialog } from "./SettingsSearchDialog"
import {
  SETTINGS_NAV_GROUPS,
  findSettingsSection,
  type SettingsSectionDefinition,
  type SettingsSectionId,
} from "./settingsNav"
import { AboutSection } from "./sections/AboutSection"
import { AppearanceSection } from "./sections/AppearanceSection"
import { AutomationsSection } from "./sections/AutomationsSection"
import { BrowserSection } from "./sections/BrowserSection"
import { CommandsSection } from "./sections/CommandsSection"
import { GeneralSection } from "./sections/GeneralSection"
import { McpSection } from "./sections/McpSection"
import { ModelSettingsSection } from "./sections/ModelSettingsSection"
import { PermissionsSection } from "./sections/PermissionsSection"
import { PluginsSection } from "./sections/PluginsSection"
import { ProjectsSection } from "./sections/ProjectsSection"
import { ProvidersSection } from "./sections/ProvidersSection"
import { SecretsSection } from "./sections/SecretsSection"
import { ShortcutsSection } from "./sections/ShortcutsSection"
import { SkillsSection } from "./sections/SkillsSection"
import { SubagentsSection } from "./sections/SubagentsSection"
import { UsageSection } from "./sections/UsageSection"
import { WebSearchSection } from "./sections/WebSearchSection"
import { WorktreesSection } from "./sections/WorktreesSection"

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
    case "providers":
      return <ProvidersSection />
    case "browser":
      return <BrowserSection />
    case "shortcuts":
      return <ShortcutsSection />
    case "subagents":
      return <SubagentsSection />
    case "permissions":
      return <PermissionsSection />
    case "plugins":
      return <PluginsSection />
    case "mcp":
      return <McpSection />
    case "skills":
      return <SkillsSection />
    case "commands":
      return <CommandsSection />
    case "automations":
      return <AutomationsSection />
    case "websearch":
      return <WebSearchSection />
    case "secrets":
      return <SecretsSection />
    case "usage":
      return <UsageSection />
    case "projects":
      return <ProjectsSection />
    case "worktrees":
      return <WorktreesSection />
    case "about":
      return <AboutSection />
  }
}

export function SettingsPage() {
  const setView = useVulcanStore((state) => state.setView)
  const refreshSettings = useVulcanStore((state) => state.refreshSettings)
  const clearSettingsStatus = useVulcanStore((state) => state.clearSettingsStatus)
  const [activeId, setActiveId] = useState<SettingsSectionId>("general")
  const [searchOpen, setSearchOpen] = useState(false)
  const mainRef = useRef<HTMLElement | null>(null)

  const activeSection =
    SETTINGS_NAV_GROUPS.flatMap((group) => group.sections).find(
      (section) => section.id === activeId,
    ) ?? SETTINGS_NAV_GROUPS[0].sections[0]

  useEffect(() => {
    mainRef.current?.scrollTo({ top: 0 })
    // Notices belong to the section that produced them; don't carry an MCP or
    // automation status into another page.
    clearSettingsStatus()
  }, [activeId, clearSettingsStatus])

  useEffect(() => {
    void refreshSettings()
  }, [refreshSettings])

  useEffect(() => {
    const handler = (event: Event) => {
      const detail = (event as CustomEvent<unknown>).detail
      if (typeof detail !== "string") return
      const section = findSettingsSection(detail)
      if (section) setActiveId(section.id)
    }
    window.addEventListener("vulcan:open-settings", handler)
    return () => window.removeEventListener("vulcan:open-settings", handler)
  }, [])

  return (
    <div className="grid h-full min-h-0 grid-cols-[68px_minmax(0,1fr)] lg:grid-cols-[268px_minmax(0,1fr)]">
      <aside className="min-w-0">
        <div className="flex h-full flex-col">
          <div className="h-12 shrink-0" />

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
        <div className="h-3 shrink-0" />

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
