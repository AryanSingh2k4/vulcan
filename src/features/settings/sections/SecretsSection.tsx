import { SettingsEmptyState } from "../SettingsControls"

export function SecretsSection() {
  return (
    <SettingsEmptyState
      title="Loading secrets"
      description="Reading environment secrets stored by the local engine."
    />
  )
}
