import * as DropdownMenu from "@radix-ui/react-dropdown-menu"
import { Check, ChevronDown } from "lucide-react"
import { modelOptions } from "../../lib/data/mock"
import { useVulcanStore } from "../../lib/store/useVulcanStore"
import { cn } from "../../lib/utils"

export function ModelPicker({ compact = false }: { compact?: boolean }) {
  const model = useVulcanStore((state) => state.model)
  const setModel = useVulcanStore((state) => state.setModel)
  const selected = modelOptions.find((option) => option.id === model) ?? modelOptions[0]

  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <button
          className={cn(
            "flex h-7 items-center gap-1.5 rounded-md border border-border bg-surface px-2 text-ui-xs text-foreground-subtle transition-colors hover:bg-surface-hover hover:text-foreground",
            compact && "border-transparent bg-transparent px-1.5 hover:bg-surface",
          )}
          aria-label="Choose model"
        >
          <span className="max-w-[150px] truncate">{selected.label}</span>
          <ChevronDown className="size-3 text-foreground-subtlest" />
        </button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={6}
          className="z-50 w-64 animate-vulcan-fade-in rounded-lg border border-border bg-menu p-1 shadow-panel"
        >
          <DropdownMenu.Label className="px-2 py-1.5 text-ui-2xs font-medium uppercase tracking-[0.12em] text-foreground-subtlest">
            Model
          </DropdownMenu.Label>
          {modelOptions.map((option) => (
            <DropdownMenu.Item
              key={option.id}
              onSelect={() => setModel(option.id)}
              className="flex cursor-default items-center gap-2 rounded-md px-2 py-1.5 text-ui-sm text-foreground-subtle outline-none transition-colors data-[highlighted]:bg-menu-hover data-[highlighted]:text-foreground"
            >
              <span className="min-w-0 flex-1">
                <span className="block truncate text-ui-sm text-foreground">{option.label}</span>
                <span className="block truncate text-ui-2xs text-foreground-subtlest">
                  {option.provider}
                </span>
              </span>
              {option.id === selected.id && <Check className="size-3.5 text-foreground" />}
            </DropdownMenu.Item>
          ))}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  )
}
