import { useEffect, useState } from "react"
import { cn } from "../../../lib/utils"
import {
  applyThemeMode,
  readStoredThemeMode,
  THEME_OPTIONS,
  type ThemeMode,
} from "../../../lib/settings/theme"
import {
  applyUiFontSize,
  MAX_UI_FONT_SIZE,
  MIN_UI_FONT_SIZE,
  readStoredUiFontSize,
} from "../../../lib/settings/fontSize"
import { SettingsGroupCard, SettingsRow, SettingsSelect } from "../SettingsControls"

function FontSizeInput({
  value,
  onChange,
  ariaLabel,
}: {
  value: number
  onChange: (value: number) => void
  ariaLabel: string
}) {
  const [draft, setDraft] = useState(String(value))

  const commit = () => {
    const parsed = draft.trim() === "" ? Number.NaN : Number(draft)
    const nextValue = Number.isFinite(parsed)
      ? Math.min(MAX_UI_FONT_SIZE, Math.max(MIN_UI_FONT_SIZE, Math.round(parsed)))
      : value
    setDraft(String(nextValue))
    if (nextValue !== value) onChange(nextValue)
  }

  return (
    <div className="relative w-28">
      <input
        type="number"
        inputMode="numeric"
        min={MIN_UI_FONT_SIZE}
        max={MAX_UI_FONT_SIZE}
        step={1}
        value={draft}
        aria-label={ariaLabel}
        onChange={(event) => setDraft(event.currentTarget.value)}
        onBlur={commit}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            event.currentTarget.blur()
          } else if (event.key === "Escape") {
            event.preventDefault()
            setDraft(String(value))
          }
        }}
        className={cn(
          "h-8 w-full rounded-lg border border-input-border bg-input pl-3 pr-8 text-right text-ui-base tabular-nums text-foreground transition-colors",
          "hover:border-input-border-hover focus-visible:border-input-border-focused focus-visible:ring-1 focus-visible:ring-input-border-focused",
          "[appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none",
        )}
      />
      <span className="pointer-events-none absolute inset-y-0 right-2 flex items-center text-ui-base text-foreground-subtle">
        px
      </span>
    </div>
  )
}

export function AppearanceSection() {
  const [themeMode, setThemeMode] = useState<ThemeMode>(readStoredThemeMode)
  const [fontSize, setFontSize] = useState(readStoredUiFontSize)

  useEffect(() => {
    applyThemeMode(themeMode)
  }, [themeMode])

  useEffect(() => {
    applyUiFontSize(fontSize)
  }, [fontSize])

  return (
    <div className="space-y-4">
      <SettingsGroupCard>
        <SettingsRow
          label="Theme mode"
          description="System follows the operating system. Vulcan Dark and Vulcan Light pin a theme."
          control={
            <SettingsSelect
              ariaLabel="Theme mode"
              value={themeMode}
              options={THEME_OPTIONS}
              onChange={(value) => setThemeMode(value as ThemeMode)}
            />
          }
        />
        <SettingsRow
          label="UI font size"
          description="Scales interface text only. Icons, spacing, and window geometry keep their size."
          control={
            <FontSizeInput
              key={fontSize}
              ariaLabel="UI font size"
              value={fontSize}
              onChange={setFontSize}
            />
          }
        />
      </SettingsGroupCard>
      <p className="text-ui-sm leading-6 text-foreground-subtle">
        Interface text currently renders at {fontSize}px with the{" "}
        {THEME_OPTIONS.find((option) => option.value === themeMode)?.label ?? "Vulcan Dark"} theme.
      </p>
    </div>
  )
}
