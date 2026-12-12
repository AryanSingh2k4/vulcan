import * as DropdownMenu from "@radix-ui/react-dropdown-menu"
import { Check, ChevronDown, Package, Search } from "lucide-react"
import { useMemo, useState } from "react"
import { modelOptions } from "../../lib/data/mock"
import type { ModelChoice } from "../../lib/data/types"
import { useVulcanStore } from "../../lib/store/useVulcanStore"
import { cn } from "../../lib/utils"

const fallbackModels: ModelChoice[] = modelOptions.map((option) => ({
  id: option.id,
  providerID: "mock",
  label: option.label,
  provider: option.provider,
}))

export function ModelPicker({ compact = false }: { compact?: boolean }) {
  const model = useVulcanStore((state) => state.model)
  const models = useVulcanStore((state) => state.models)
  const setModel = useVulcanStore((state) => state.setModel)
  const [query, setQuery] = useState("")
  const options = models.length > 0 ? models : fallbackModels
  const selected = options.find((option) => option.id === model) ?? options[0]

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase()
    if (!needle) return options
    return options.filter((option) =>
      `${option.label} ${option.provider} ${option.id}`.toLowerCase().includes(needle),
    )
  }, [options, query])

  return (
    <DropdownMenu.Root onOpenChange={(open) => !open && setQuery("")}>
      <DropdownMenu.Trigger asChild>
        <button
          type="button"
          aria-label="Choose model"
          className={cn(
            "flex h-7 w-fit max-w-64 min-w-0 items-center justify-between gap-1 rounded-lg pl-2 pr-1.5 text-ui-base whitespace-nowrap text-foreground transition-colors hover:bg-hover",
            compact && "max-w-56",
          )}
        >
          <Package className="size-4 shrink-0 text-foreground-subtle" />
          <span className="hidden min-w-0 truncate text-left @min-[30rem]/composer:block">
            {selected?.label ?? "Select model"}
          </span>
          <ChevronDown className="size-3.5 shrink-0 text-foreground-subtle" />
        </button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          side="top"
          sideOffset={4}
          className="z-50 w-72 animate-vulcan-fade-in overflow-y-hidden rounded-lg border border-popover-border bg-menu p-1 text-foreground shadow-md [app-region:no-drag]"
        >
          <div className="flex items-center gap-2 py-1 pl-2">
            <span className="shrink-0 py-1.5 text-ui-sm font-normal text-foreground-subtle">
              Models
            </span>
            <div className="relative min-w-0 flex-1">
              <Search className="pointer-events-none absolute left-2 top-1/2 size-3.5 -translate-y-1/2 text-foreground-subtle" />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search models"
                className="h-6 w-full rounded-full border border-transparent bg-transparent pl-7 pr-2 text-ui-sm text-foreground outline-none placeholder:text-foreground-subtlest hover:border-border focus:border-border"
              />
            </div>
          </div>

          <div className="-mx-1 my-1 h-px bg-border/50" />

          <div className="max-h-60 overflow-y-auto">
            {filtered.map((option) => {
              const active = option.id === selected?.id
              return (
                <DropdownMenu.Item
                  key={`${option.providerID}:${option.id}`}
                  onSelect={() => setModel(option.id)}
                  className="relative flex min-h-8 w-full cursor-default items-center gap-2 rounded-md py-1.5 pl-2 pr-8 text-left text-ui-base text-foreground outline-none data-[highlighted]:bg-menu-hover"
                >
                  <span className="min-w-0 flex-1 truncate">{option.label}</span>
                  <span className="max-w-48 shrink-0 truncate rounded-full bg-surface px-1 py-px text-ui-xs font-medium leading-normal text-foreground-subtle">
                    {option.provider}
                  </span>
                  {active ? (
                    <Check className="absolute right-2 size-4 text-foreground-subtle" />
                  ) : null}
                </DropdownMenu.Item>
              )
            })}
            {filtered.length === 0 ? (
              <div className="px-2 py-3 text-ui-sm text-foreground-subtle">No models found</div>
            ) : null}
          </div>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  )
}
