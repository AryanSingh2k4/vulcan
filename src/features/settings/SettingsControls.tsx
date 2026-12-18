import type { ReactNode, TextareaHTMLAttributes } from "react"
import { ChevronDown } from "lucide-react"
import { Badge, type BadgeProps } from "../../components/ui/badge"
import { Button, type ButtonProps } from "../../components/ui/button"
import { StatusDot, type DotTone } from "../../components/ui/status-dot"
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
  id,
  name,
  type = "text",
  defaultValue,
  value,
  onChange,
  placeholder,
  disabled,
  ariaLabel,
  className,
  autoComplete,
  spellCheck,
}: {
  id?: string
  name?: string
  type?: "text" | "url" | "datetime-local"
  defaultValue?: string
  value?: string
  onChange?: (value: string) => void
  placeholder?: string
  disabled?: boolean
  ariaLabel: string
  className?: string
  autoComplete?: string
  spellCheck?: boolean
}) {
  return (
    <input
      id={id}
      name={name}
      type={type}
      defaultValue={value === undefined ? defaultValue : undefined}
      value={value}
      onChange={(event) => onChange?.(event.currentTarget.value)}
      placeholder={placeholder}
      aria-label={ariaLabel}
      disabled={disabled}
      autoComplete={autoComplete}
      spellCheck={spellCheck}
      className={cn(
        "h-8 w-full min-w-0 rounded-lg border border-input-border bg-input px-3 text-ui-base text-foreground transition-colors",
        "placeholder:text-foreground-subtlest hover:border-input-border-hover",
        "focus-visible:border-input-border-focused focus-visible:ring-1 focus-visible:ring-input-border-focused",
        "disabled:cursor-not-allowed disabled:opacity-60",
        "focus-visible:outline-none",
        className,
      )}
    />
  )
}

export function SettingsTextarea({
  id,
  name,
  value,
  onChange,
  placeholder,
  rows = 3,
  disabled,
  ariaLabel,
  className,
  ...props
}: {
  id?: string
  name?: string
  value: string
  onChange?: (value: string) => void
  placeholder?: string
  rows?: number
  disabled?: boolean
  ariaLabel: string
  className?: string
} & Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "value" | "onChange" | "rows">) {
  return (
    <textarea
      id={id}
      name={name}
      value={value}
      rows={rows}
      placeholder={placeholder}
      aria-label={ariaLabel}
      disabled={disabled}
      onChange={(event) => onChange?.(event.currentTarget.value)}
      className={cn(
        "w-full min-w-0 resize-y rounded-lg border border-input-border bg-input px-3 py-2 text-ui-base leading-6 text-foreground transition-colors",
        "placeholder:text-foreground-subtlest hover:border-input-border-hover",
        "focus-visible:border-input-border-focused focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-input-border-focused",
        "disabled:cursor-not-allowed disabled:opacity-60",
        className,
      )}
      {...props}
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
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-border-focused focus-visible:ring-offset-2 focus-visible:ring-offset-card",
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

export function SettingsButton({ className, ...props }: ButtonProps) {
  return (
    <Button
      className={cn(
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-border-focused",
        className,
      )}
      {...props}
    />
  )
}

export function SettingsBadge({ className, ...props }: BadgeProps) {
  return <Badge className={cn("text-ui-sm", className)} {...props} />
}

export function SettingsStatusDot({
  tone = "neutral",
  pulse = false,
  label,
  className,
}: {
  tone?: DotTone
  pulse?: boolean
  label?: string
  className?: string
}) {
  return (
    <span
      className={cn("inline-flex shrink-0 items-center", className)}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      title={label}
    >
      <StatusDot tone={tone} pulse={pulse} />
    </span>
  )
}

export interface SettingsSegmentedOption<TValue extends string> {
  value: TValue
  label: string
}

export function SettingsSegmentedControl<TValue extends string>({
  value,
  options,
  onChange,
  ariaLabel,
  disabled,
}: {
  value: TValue
  options: readonly SettingsSegmentedOption<TValue>[]
  onChange: (value: TValue) => void
  ariaLabel: string
  disabled?: boolean
}) {
  return (
    <div
      role="group"
      aria-label={ariaLabel}
      className="inline-flex h-8 shrink-0 items-center rounded-full bg-surface p-0.5"
    >
      {options.map((option) => {
        const active = option.value === value
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={active}
            disabled={disabled}
            onClick={() => onChange(option.value)}
            className={cn(
              "h-7 rounded-full px-2.5 text-ui-base font-medium transition-colors",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-border-focused",
              "disabled:cursor-not-allowed disabled:opacity-60",
              active
                ? "bg-background text-foreground"
                : "text-foreground-subtle hover:text-foreground",
            )}
          >
            {option.label}
          </button>
        )
      })}
    </div>
  )
}

export function SettingsFormField({
  label,
  htmlFor,
  description,
  error,
  children,
}: {
  label: string
  htmlFor?: string
  description?: ReactNode
  error?: string
  children: ReactNode
}) {
  return (
    <div className="min-w-0 space-y-1.5">
      <label htmlFor={htmlFor} className="block text-ui-base font-medium text-foreground">
        {label}
      </label>
      {children}
      {description ? (
        <p className="text-ui-sm leading-5 text-foreground-subtle">{description}</p>
      ) : null}
      {error ? (
        <p role="alert" className="text-ui-sm leading-5 text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  )
}

export function SettingsResourceHeader({
  title,
  count,
  actions,
}: {
  title: string
  count?: number
  actions?: ReactNode
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h3 className="flex min-h-7 items-center gap-1.5 text-ui-base font-medium text-foreground">
        {title}
        {typeof count === "number" ? (
          <span className="text-ui-sm font-normal tabular-nums text-foreground-subtle">
            {count}
          </span>
        ) : null}
      </h3>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  )
}

export function SettingsNotice({
  children,
  tone = "default",
  role,
  onDismiss,
}: {
  children: ReactNode
  tone?: "default" | "error" | "success" | "warning"
  role?: "alert" | "status"
  onDismiss?: () => void
}) {
  const toneClass =
    tone === "error"
      ? "border-destructive/30 bg-destructive-soft text-destructive"
      : tone === "success"
        ? "border-success/30 bg-success-soft text-success"
        : tone === "warning"
          ? "border-warning/30 bg-warning-soft text-warning"
          : "border-border bg-surface text-foreground-subtle"
  const content = (
    <div
      role={role ?? (tone === "error" ? "alert" : undefined)}
      className={cn("rounded-lg border px-3 py-2 text-ui-base leading-6", toneClass)}
    >
      {onDismiss ? (
        <div className="flex items-start justify-between gap-3">
          <span className="min-w-0 break-words">{children}</span>
          <button
            type="button"
            aria-label="Dismiss notice"
            onClick={onDismiss}
            className="shrink-0 rounded-md px-1.5 py-0.5 text-ui-sm font-medium underline-offset-2 hover:bg-hover hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-input-border-focused"
          >
            Dismiss
          </button>
        </div>
      ) : (
        children
      )}
    </div>
  )
  return content
}

export function SettingsActionNotices({
  error,
  message,
  onDismiss,
}: {
  error?: string | null
  message?: string | null
  onDismiss?: () => void
}) {
  if (!error && !message) return null
  return (
    <div className="space-y-2" role="status" aria-live="polite">
      {error ? (
        <SettingsNotice tone="error" onDismiss={onDismiss}>
          {error}
        </SettingsNotice>
      ) : null}
      {message ? (
        <SettingsNotice tone="success" onDismiss={onDismiss}>
          {message}
        </SettingsNotice>
      ) : null}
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
