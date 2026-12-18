import {
  Check,
  ChevronDown,
  ExternalLink,
  LoaderCircle,
  Send,
  X,
} from "lucide-react"
import { useId, useRef, useState, type FormEvent } from "react"
import { Button } from "../../components/ui/button"
import type { FormQuestionField, Need } from "../../lib/data/types"
import { useVulcanStore } from "../../lib/store/useVulcanStore"
import { inTauri } from "../../lib/tauri"
import { cn } from "../../lib/utils"
import { SettingsSwitch } from "../settings/SettingsControls"
import {
  initialFormAnswers,
  normalizeFormAnswers,
  validateFormAnswers,
  type FormDraft,
  type FormDraftValue,
  type FormErrors,
} from "./form"
import { safeExternalUrl } from "./helpers"

const focusRing = "focus-visible:ring-2 focus-visible:ring-input-border-focused"

const inputClass = cn(
  "h-8 w-full min-w-0 rounded-lg border border-input-border bg-input px-2.5 text-ui-sm text-foreground transition-colors",
  "placeholder:text-foreground-subtlest hover:border-input-border-hover",
  "focus-visible:border-input-border-focused focus-visible:ring-1 focus-visible:ring-input-border-focused",
  "disabled:cursor-not-allowed disabled:opacity-60",
)

async function openExternalUrl(url: string) {
  if (inTauri()) {
    try {
      const { openUrl } = await import("@tauri-apps/plugin-opener")
      await openUrl(url)
      return
    } catch {
      // Fall through to the browser opener when the native plugin is unavailable.
    }
  }
  window.open(url, "_blank", "noopener,noreferrer")
}

function FieldTitle({
  field,
  id,
  htmlFor,
}: {
  field: FormQuestionField
  id: string
  htmlFor?: string
}) {
  const content = (
    <>
      {field.title}
      {field.required && field.type !== "external" ? (
        <>
          <span aria-hidden="true" className="text-destructive">
            *
          </span>
          <span className="sr-only"> (required)</span>
        </>
      ) : null}
    </>
  )
  const className = "flex items-center gap-1 text-ui-xs font-medium text-foreground"
  if (htmlFor) {
    return (
      <label id={id} htmlFor={htmlFor} className={className}>
        {content}
      </label>
    )
  }
  return (
    <span id={id} className={className}>
      {content}
    </span>
  )
}

function numericHint(field: FormQuestionField): string | undefined {
  const parts: string[] = []
  if (field.type === "integer") parts.push("Whole number")
  if (field.minimum !== undefined && field.maximum !== undefined) {
    parts.push(`${field.minimum} to ${field.maximum}`)
  } else if (field.minimum !== undefined) {
    parts.push(`Minimum ${field.minimum}`)
  } else if (field.maximum !== undefined) {
    parts.push(`Maximum ${field.maximum}`)
  }
  return parts.length > 0 ? parts.join(" · ") : undefined
}

function multiSelectHint(field: FormQuestionField): string | undefined {
  const parts: string[] = []
  if (field.minItems !== undefined && field.maxItems !== undefined) {
    parts.push(`${field.minItems}-${field.maxItems} selected`)
  } else if (field.minItems !== undefined) {
    parts.push(`Select at least ${field.minItems}`)
  } else if (field.maxItems !== undefined) {
    parts.push(`Select at most ${field.maxItems}`)
  }
  return parts.length > 0 ? parts.join(" · ") : undefined
}

export interface QuestionFormProps {
  need: Need
}

export function QuestionForm({ need }: QuestionFormProps) {
  const fields = need.formFields ?? []
  const baseId = useId()
  const formRef = useRef<HTMLFormElement | null>(null)
  const [draft, setDraft] = useState<FormDraft>(() => initialFormAnswers(fields))
  const [errors, setErrors] = useState<FormErrors>({})
  const [submitting, setSubmitting] = useState(false)

  const replyForm = useVulcanStore((state) => state.replyForm)
  const cancelForm = useVulcanStore((state) => state.cancelForm)
  const clearActionStatus = useVulcanStore((state) => state.clearActionStatus)
  const openTask = useVulcanStore((state) => state.openTask)

  function updateField(key: string, value: FormDraftValue) {
    setDraft((previous) => ({ ...previous, [key]: value }))
    setErrors((previous) => {
      if (!previous[key]) return previous
      const next = { ...previous }
      delete next[key]
      return next
    })
  }

  function focusField(key: string) {
    requestAnimationFrame(() => {
      const nodes = formRef.current?.querySelectorAll<HTMLElement>("[data-field-key]")
      if (!nodes) return
      for (const node of Array.from(nodes)) {
        if (node.dataset.fieldKey === key) {
          node.focus()
          return
        }
      }
    })
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting) return
    const nextErrors = validateFormAnswers(fields, draft)
    setErrors(nextErrors)
    const firstInvalid = fields.find((field) => nextErrors[field.key])
    if (firstInvalid) {
      focusField(firstInvalid.key)
      return
    }
    setSubmitting(true)
    clearActionStatus()
    try {
      await replyForm(need.id, normalizeFormAnswers(fields, draft))
    } finally {
      setSubmitting(false)
    }
  }

  async function handleCancel() {
    if (submitting) return
    setSubmitting(true)
    clearActionStatus()
    try {
      await cancelForm(need.id)
    } finally {
      setSubmitting(false)
    }
  }

  if (fields.length === 0) {
    return (
      <div className="space-y-2.5">
        <p className="rounded-lg border border-border bg-background/50 px-2.5 py-2 text-ui-xs leading-5 text-foreground-subtle">
          {need.detail || "This question has no fields to answer here. Open the task to respond in chat."}
        </p>
        <div className="flex flex-wrap items-center gap-1.5">
          <Button
            type="button"
            size="sm"
            variant="secondary"
            onClick={() => openTask(need.taskId)}
            className={focusRing}
          >
            Open task
          </Button>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            disabled={submitting}
            onClick={() => void handleCancel()}
            className={focusRing}
          >
            <X className="size-3" aria-hidden="true" />
            Cancel question
          </Button>
        </div>
      </div>
    )
  }

  return (
    <form
      ref={formRef}
      noValidate
      onSubmit={(event) => void handleSubmit(event)}
      className="space-y-3 rounded-lg border border-border bg-background/50 p-3"
    >
      {fields.map((field) => {
        const fieldId = `${baseId}-${field.key}`
        const labelId = `${fieldId}-label`
        const descriptionId = field.description ? `${fieldId}-description` : undefined
        const hintId = `${fieldId}-hint`
        const error = errors[field.key]
        const errorId = error ? `${fieldId}-error` : undefined
        const value = draft[field.key]

        if (field.type === "external") {
          const url = safeExternalUrl(field.url)
          return (
            <div
              key={field.key}
              className="rounded-lg border border-border-subtle bg-surface/40 px-2.5 py-2"
            >
              <FieldTitle field={field} id={labelId} />
              {field.description ? (
                <p
                  id={descriptionId}
                  className="mt-0.5 text-ui-xs leading-4 text-foreground-subtle"
                >
                  {field.description}
                </p>
              ) : null}
              <div className="mt-1.5 flex flex-wrap items-center gap-2">
                <span
                  className="min-w-0 flex-1 truncate font-mono text-ui-xs text-foreground-subtle"
                  title={field.url}
                >
                  {field.url ?? "No URL provided"}
                </span>
                {url ? (
                  <Button
                    type="button"
                    size="xs"
                    variant="secondary"
                    onClick={() => void openExternalUrl(url)}
                    className={focusRing}
                  >
                    <ExternalLink className="size-3" aria-hidden="true" />
                    Open link
                  </Button>
                ) : null}
              </div>
            </div>
          )
        }

        const describedBy =
          [descriptionId, errorId].filter((item): item is string => Boolean(item)).join(" ") ||
          undefined

        if (field.type === "boolean") {
          return (
            <div
              key={field.key}
              className="flex items-start justify-between gap-3 rounded-lg border border-border-subtle bg-surface/40 px-2.5 py-2"
            >
              <div className="min-w-0">
                <FieldTitle field={field} id={labelId} />
                {field.description ? (
                  <p
                    id={descriptionId}
                    className="mt-0.5 text-ui-xs leading-4 text-foreground-subtle"
                  >
                    {field.description}
                  </p>
                ) : null}
              </div>
              <SettingsSwitch
                checked={Boolean(value)}
                disabled={submitting}
                ariaLabel={field.title}
                onCheckedChange={(checked) => updateField(field.key, checked)}
              />
            </div>
          )
        }

        if (field.type === "multiselect") {
          const selected = Array.isArray(value) ? value : []
          const options = field.options ?? []
          const atMax =
            field.maxItems !== undefined && selected.length >= field.maxItems
          const hint = multiSelectHint(field)
          return (
            <div
              key={field.key}
              role="group"
              aria-labelledby={labelId}
              aria-describedby={describedBy}
              className="space-y-1.5"
            >
              <FieldTitle field={field} id={labelId} />
              {field.description ? (
                <p
                  id={descriptionId}
                  className="text-ui-xs leading-4 text-foreground-subtle"
                >
                  {field.description}
                </p>
              ) : null}
              {options.length === 0 ? (
                <p className="text-ui-xs text-foreground-subtlest">
                  No options available.
                </p>
              ) : (
                <div className="space-y-0.5">
                  {options.map((option, index) => {
                    const checked = selected.includes(option.value)
                    const disabled = submitting || (!checked && atMax)
                    return (
                      <label
                        key={option.value}
                        className={cn(
                          "group flex items-start gap-2 rounded-lg px-2 py-1.5 transition-colors hover:bg-hover",
                          disabled
                            ? "cursor-not-allowed opacity-60 hover:bg-transparent"
                            : "cursor-pointer",
                        )}
                      >
                        <input
                          type="checkbox"
                          className="peer sr-only"
                          checked={checked}
                          disabled={disabled}
                          data-field-key={index === 0 ? field.key : undefined}
                          aria-invalid={error ? true : undefined}
                          aria-describedby={describedBy}
                          onChange={(event) => {
                            const next = event.target.checked
                              ? [...selected, option.value]
                              : selected.filter((item) => item !== option.value)
                            updateField(field.key, next)
                          }}
                        />
                        <span
                          aria-hidden="true"
                          className={cn(
                            "mt-0.5 flex size-4 shrink-0 items-center justify-center rounded border transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-input-border-focused",
                            checked
                              ? "border-brand bg-brand text-foreground-inverse"
                              : "border-border-strong bg-transparent text-transparent group-hover:border-foreground-subtlest",
                            error && "border-destructive/60",
                          )}
                        >
                          <Check className="size-3" strokeWidth={3} />
                        </span>
                        <span className="min-w-0">
                          <span className="block text-ui-xs text-foreground">
                            {option.label}
                          </span>
                          {option.description ? (
                            <span className="mt-0.5 block text-ui-2xs text-foreground-subtlest">
                              {option.description}
                            </span>
                          ) : null}
                        </span>
                      </label>
                    )
                  })}
                </div>
              )}
              {hint && !error ? (
                <p id={hintId} className="text-ui-2xs text-foreground-subtlest">
                  {hint}
                </p>
              ) : null}
              {error ? (
                <p id={errorId} className="text-ui-xs text-destructive">
                  {error}
                </p>
              ) : null}
            </div>
          )
        }

        if (field.type === "number" || field.type === "integer") {
          const hint = numericHint(field)
          return (
            <div key={field.key} className="space-y-1.5">
              <FieldTitle field={field} id={labelId} htmlFor={fieldId} />
              {field.description ? (
                <p
                  id={descriptionId}
                  className="text-ui-xs leading-4 text-foreground-subtle"
                >
                  {field.description}
                </p>
              ) : null}
              <input
                id={fieldId}
                data-field-key={field.key}
                type="number"
                inputMode={field.type === "integer" ? "numeric" : "decimal"}
                step={field.type === "integer" ? 1 : "any"}
                min={field.minimum}
                max={field.maximum}
                value={typeof value === "string" ? value : ""}
                placeholder={field.placeholder}
                disabled={submitting}
                aria-invalid={error ? true : undefined}
                aria-describedby={describedBy}
                onChange={(event) => updateField(field.key, event.target.value)}
                className={cn(inputClass, error && "border-destructive/60")}
              />
              {hint && !error ? (
                <p id={hintId} className="text-ui-2xs text-foreground-subtlest">
                  {hint}
                </p>
              ) : null}
              {error ? (
                <p id={errorId} className="text-ui-xs text-destructive">
                  {error}
                </p>
              ) : null}
            </div>
          )
        }

        if (field.options && field.options.length > 0) {
          const selectValue = typeof value === "string" ? value : ""
          const selectedOption = field.options.find(
            (option) => option.value === selectValue,
          )
          return (
            <div key={field.key} className="space-y-1.5">
              <FieldTitle field={field} id={labelId} htmlFor={fieldId} />
              {field.description ? (
                <p
                  id={descriptionId}
                  className="text-ui-xs leading-4 text-foreground-subtle"
                >
                  {field.description}
                </p>
              ) : null}
              <div className="relative">
                <select
                  id={fieldId}
                  data-field-key={field.key}
                  value={selectValue}
                  disabled={submitting}
                  aria-invalid={error ? true : undefined}
                  aria-describedby={describedBy}
                  onChange={(event) => updateField(field.key, event.target.value)}
                  className={cn(
                    inputClass,
                    "appearance-none pr-8",
                    error && "border-destructive/60",
                  )}
                >
                  {!selectValue ? (
                    <option value="" disabled={Boolean(field.required)}>
                      {field.placeholder ?? "Select an option"}
                    </option>
                  ) : null}
                  {field.options.map((option) => (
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
              {selectedOption?.description && !error ? (
                <p className="text-ui-2xs text-foreground-subtlest">
                  {selectedOption.description}
                </p>
              ) : null}
              {error ? (
                <p id={errorId} className="text-ui-xs text-destructive">
                  {error}
                </p>
              ) : null}
            </div>
          )
        }

        return (
          <div key={field.key} className="space-y-1.5">
            <FieldTitle field={field} id={labelId} htmlFor={fieldId} />
            {field.description ? (
              <p
                id={descriptionId}
                className="text-ui-xs leading-4 text-foreground-subtle"
              >
                {field.description}
              </p>
            ) : null}
            <input
              id={fieldId}
              data-field-key={field.key}
              type="text"
              value={typeof value === "string" ? value : ""}
              placeholder={field.placeholder}
              maxLength={field.maxLength}
              disabled={submitting}
              autoComplete="off"
              aria-invalid={error ? true : undefined}
              aria-describedby={describedBy}
              onChange={(event) => updateField(field.key, event.target.value)}
              className={cn(inputClass, error && "border-destructive/60")}
            />
            {error ? (
              <p id={errorId} className="text-ui-xs text-destructive">
                {error}
              </p>
            ) : null}
          </div>
        )
      })}

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border-subtle pt-3">
        <Button
          type="button"
          size="sm"
          variant="ghost"
          disabled={submitting}
          onClick={() => void handleCancel()}
          className={focusRing}
        >
          <X className="size-3" aria-hidden="true" />
          Cancel question
        </Button>
        <Button
          type="submit"
          size="sm"
          variant="primary"
          disabled={submitting}
          className={focusRing}
        >
          {submitting ? (
            <LoaderCircle className="size-3 animate-spin" aria-hidden="true" />
          ) : (
            <Send className="size-3" aria-hidden="true" />
          )}
          {submitting ? "Sending…" : "Send answer"}
        </Button>
      </div>
    </form>
  )
}
