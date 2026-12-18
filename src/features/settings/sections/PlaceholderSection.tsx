import type { SettingsSectionDefinition } from "../settingsNav"
import {
  SettingsEmptyState,
  SettingsGroupCard,
  SettingsNotice,
} from "../SettingsControls"

export function PlaceholderSection({ section }: { section: SettingsSectionDefinition }) {
  const placeholder = section.placeholder
  if (!placeholder) return null

  return (
    <div className="space-y-4">
      <SettingsNotice>{placeholder.note}</SettingsNotice>
      {placeholder.rows.length > 0 ? (
        <SettingsGroupCard>
          {placeholder.rows.map((row) => (
            <div key={row.label} className="border-t border-border px-4 py-3 first:border-t-0">
              <div className="text-ui-base font-medium text-foreground">{row.label}</div>
              <p className="mt-1 text-ui-base leading-6 text-foreground-subtle">
                {row.description}
              </p>
            </div>
          ))}
        </SettingsGroupCard>
      ) : (
        <SettingsEmptyState title="Not available yet" description={placeholder.note} />
      )}
    </div>
  )
}
