import { SettingsEmptyState } from "../SettingsControls"

export function PermissionsSection() {
  return (
    <SettingsEmptyState
      title="Loading permissions"
      description="Reading saved permission rules and pending requests from the local engine."
    />
  )
}
