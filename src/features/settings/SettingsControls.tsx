import type { ReactNode } from "react"
import { ChevronDown } from "lucide-react"
import { cn } from "../../lib/utils"

export function SettingsGroupCard({ children }: { children: ReactNode }) {
  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card py-0 shadow-none">
      {children}
    </div>
  )
}

export function SettingsRow({
  label,
  description,
  control,
}: {
  label: ReactNode
  description?: ReactNode
  control: ReactNode
}) {
  return (
    <div className="border-t border-border px-4 py-3 first:border-t-0">
      <div className="grid grid-cols-[minmax(0,1fr)_192px] items-center gap-4">
        <div className="min-w-0">
          <div className="text-ui-base font-medium text-foreground">{label}</div>
          {description ? (
            <div className="mt-1 text-ui-base leading-6 text-foreground-subtle">{description}</div>
          ) : null}
        </div>
        <div className="flex w-full min-w-0 flex-nowrap items-center justify-end gap-2">
          {control}
        </div>
      </div>
    </div>
  )
}

export interface SettingsSelectOption {
  value: string
  label: string
}

export function SettingsSelect({
  value,
  options,
  onChange,
  disabled,
  ariaLabel,
  className,
}: {
  value: string
  options: readonly SettingsSelectOption[]
  onChange?: (value: string) => void
  disabled?: boolean
  ariaLabel: string
  className?: string
}) {
  return (
    <div className={cn("relative w-full min-w-0", className)}>
      <select
        value={value}
        aria-label={ariaLabel}
        disabled={disabled}
        onChange={(event) => onChange?.(event.currentTarget.value)}
        className={cn(
          "h-8 w-full appearance-none rounded-lg border border-input-border bg-input pl-3 pr-8 text-ui-base text-foreground transition-colors",
          "hover:border-input-border-hover focus-visible:border-input-border-focused focus-visible:ring-1 focus-visible:ring-input-border-focused",
          "disabled:cursor-not-allowed disabled:opacity-60",
        )}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <ChevronDown
        aria-hidden="true"
        className="pointer-events-none absolute right-2.5 top-1/2 size-3.5 -translate-y-1/2 text-foreground-subtle"
      />
    </div>
  )
}

export function SettingsInput({
  defaultValue,
  placeholder,
  disabled,
  ariaLabel,
  className,
}: {
  defaultValue?: string
  placeholder?: string
  disabled?: boolean
  ariaLabel: string
  className?: string
}) {
  return (
    <input
      type="text"
      defaultValue={defaultValue}
      placeholder={placeholder}
      aria-label={ariaLabel}
      disabled={disabled}
      className={cn(
        "h-8 w-full min-w-0 rounded-lg border border-input-border bg-input px-3 text-ui-base text-foreground transition-colors",
        "placeholder:text-foreground-subtlest hover:border-input-border-hover",
        "focus-visible:border-input-border-focused focus-visible:ring-1 focus-visible:ring-input-border-focused",
        "disabled:cursor-not-allowed disabled:opacity-60",
        className,
      )}
    />
  )
}

export function SettingsSwitch({
  checked,
  onCheckedChange,
  disabled,
  ariaLabel,
}: {
  checked: boolean
  onCheckedChange?: (checked: boolean) => void
  disabled?: boolean
  ariaLabel: string
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      disabled={disabled}
      onClick={() => onCheckedChange?.(!checked)}
      className={cn(
        "relative inline-flex h-[18px] w-8 shrink-0 items-center rounded-full p-px transition-colors",
        "focus-visible:ring-2 focus-visible:ring-input-border-focused focus-visible:ring-offset-2 focus-visible:ring-offset-card",
        "disabled:cursor-not-allowed disabled:opacity-50",
        checked ? "bg-primary" : "bg-secondary",
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "pointer-events-none block size-4 rounded-full transition-transform",
          checked
            ? "translate-x-[14px] bg-primary-foreground"
            : "translate-x-0 bg-foreground-subtle",
        )}
      />
    </button>
  )
}

export function SettingsNotice({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-lg border border-border bg-surface px-3 py-2 text-ui-base text-foreground-subtle">
      {children}
    </div>
  )
}

export function SettingsEmptyState({
  title,
  description,
  actions,
}: {
  title: string
  description: string
  actions?: ReactNode
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-border bg-transparent px-4 py-10 text-center">
      <div className="space-y-1">
        <div className="text-ui-base font-medium text-foreground">{title}</div>
        <div className="text-ui-sm text-foreground-subtle">{description}</div>
      </div>
      {actions ? (
        <div className="flex flex-wrap items-center justify-center gap-2">{actions}</div>
      ) : null}
    </div>
  )
}
