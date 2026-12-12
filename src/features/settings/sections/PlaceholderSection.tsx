import { Button } from "../../../components/ui/button"
import type { PlaceholderRow, SettingsSectionDefinition } from "../settingsNav"
import {
  SettingsGroupCard,
  SettingsInput,
  SettingsNotice,
  SettingsRow,
  SettingsSelect,
  SettingsSwitch,
} from "../SettingsControls"

function PlaceholderControl({ row }: { row: PlaceholderRow }) {
  switch (row.kind) {
    case "switch":
      return (
        <SettingsSwitch
          ariaLabel={row.label}
          checked={row.checked ?? false}
          disabled
        />
      )
    case "select":
      return (
        <SettingsSelect
          ariaLabel={row.label}
          value={row.value}
          disabled
          options={(row.options ?? [row.value]).map((option) => ({
            value: option,
            label: option,
          }))}
        />
      )
    case "input":
      return (
        <SettingsInput
          ariaLabel={row.label}
          placeholder={row.placeholder}
          disabled
        />
      )
    case "button":
      return (
        <Button type="button" variant="secondary" size="sm" disabled>
          {row.actionLabel}
        </Button>
      )
  }
}

export function PlaceholderSection({ section }: { section: SettingsSectionDefinition }) {
  const placeholder = section.placeholder
  if (!placeholder) return null

  return (
    <div className="space-y-4">
      <SettingsNotice>{placeholder.note}</SettingsNotice>
      <SettingsGroupCard>
        {placeholder.rows.map((row) => (
          <SettingsRow
            key={row.label}
            label={row.label}
            description={row.description}
            control={<PlaceholderControl row={row} />}
          />
        ))}
      </SettingsGroupCard>
    </div>
  )
}
