import { Check } from "lucide-react"
import { useVulcanStore } from "../../../lib/store/useVulcanStore"
import { providerDisplayName, scrubEngineBrand } from "../displayHelpers"
import { SettingsEmptyState, SettingsGroupCard, SettingsNotice } from "../SettingsControls"

export function ModelSettingsSection() {
  const models = useVulcanStore((state) => state.models)
  const selectedModel = useVulcanStore((state) => state.model)
  const setModel = useVulcanStore((state) => state.setModel)

  return (
    <div className="space-y-4">
      {models.length > 0 ? (
        <SettingsGroupCard>
          {models.map((model) => {
            const selected = model.id === selectedModel
            return (
              <button
                key={`${model.providerID}:${model.id}`}
                type="button"
                aria-pressed={selected}
                onClick={() => setModel(model.id)}
                className="flex w-full items-center gap-3 border-t border-border px-4 py-3 text-left transition-colors first:border-t-0 hover:bg-surface focus-visible:bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-input-border-focused"
              >
                <span className="flex min-w-0 flex-1 flex-col gap-1">
                  <span className="flex min-w-0 items-center gap-2">
                    <span className="truncate text-ui-base font-medium text-foreground">
                      {model.label}
                    </span>
                    <span className="shrink-0 rounded-md bg-surface px-2 py-0.5 text-ui-xs font-medium text-foreground-subtle">
                      {providerDisplayName({ providerID: model.providerID, name: model.provider })}
                    </span>
                  </span>
                  <span className="truncate font-mono text-ui-sm text-foreground-subtle">
                    {scrubEngineBrand(model.id)}
                  </span>
                </span>
                {selected ? (
                  <span className="flex shrink-0 items-center gap-1.5 text-ui-sm text-foreground">
                    <Check className="size-4" aria-hidden="true" />
                    <span className="sr-only">Selected model</span>
                  </span>
                ) : null}
              </button>
            )
          })}
        </SettingsGroupCard>
      ) : (
        <SettingsEmptyState
          title="No models available"
          description="The local engine has not reported any chat models yet. Start the engine and reopen settings."
        />
      )}
      <SettingsNotice>
        The selected model applies to new requests in this workspace. Model availability comes from
        the local engine and cannot be edited here.
      </SettingsNotice>
    </div>
  )
}
