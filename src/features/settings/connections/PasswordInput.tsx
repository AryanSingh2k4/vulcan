import { cn } from "../../../lib/utils"

export function PasswordInput({
  id,
  name,
  value,
  onChange,
  placeholder,
  disabled,
  ariaLabel,
  className,
  autoComplete = "off",
  spellCheck = false,
}: {
  id?: string
  name?: string
  value: string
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
      type="password"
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
