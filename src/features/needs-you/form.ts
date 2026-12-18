import type { FormQuestionField } from "../../lib/data/types"

/** Values accepted by the store's `replyForm` action. */
export type FormAnswerValue = string | number | boolean | string[]

/** Draft state held by the inline question form while the user edits it. */
export type FormDraftValue = string | boolean | string[]

export type FormDraft = Record<string, FormDraftValue>
export type FormAnswers = Record<string, FormAnswerValue>
export type FormErrors = Record<string, string>

function stringifyDefault(value: FormQuestionField["default"]): string {
  if (typeof value === "string") return value
  if (typeof value === "number" || typeof value === "boolean") return String(value)
  return ""
}

function initialValue(field: FormQuestionField): FormDraftValue {
  switch (field.type) {
    case "string":
      return typeof field.default === "string" ? field.default : stringifyDefault(field.default)
    case "number":
    case "integer": {
      if (typeof field.default === "number" && Number.isFinite(field.default)) {
        return String(field.default)
      }
      if (typeof field.default === "string") return field.default
      return ""
    }
    case "boolean":
      if (typeof field.default === "boolean") return field.default
      if (typeof field.default === "string") return field.default.toLowerCase() === "true"
      return false
    case "multiselect":
      return Array.isArray(field.default)
        ? field.default.filter((item): item is string => typeof item === "string")
        : []
    case "external":
      return ""
  }
}

/**
 * Build controlled draft values for every answerable field. External link
 * fields are informational and never part of the submitted answer.
 */
export function initialFormAnswers(fields: FormQuestionField[]): FormDraft {
  const draft: FormDraft = {}
  for (const field of fields) {
    if (field.type === "external") continue
    draft[field.key] = initialValue(field)
  }
  return draft
}

function asText(value: FormDraftValue | undefined): string {
  if (typeof value === "string") return value
  if (typeof value === "number" || typeof value === "boolean") return String(value)
  return ""
}

function asStringArray(value: FormDraftValue | undefined): string[] {
  if (!Array.isArray(value)) return []
  return value.filter((item): item is string => typeof item === "string")
}

/**
 * Validate the draft against the field definitions. Returns a map of
 * `field.key -> message`; an empty object means the form can be submitted.
 */
export function validateFormAnswers(
  fields: FormQuestionField[],
  answers: FormDraft,
): FormErrors {
  const errors: FormErrors = {}

  for (const field of fields) {
    if (field.type === "external") continue
    const raw = answers[field.key]

    switch (field.type) {
      case "string": {
        const value = asText(raw).trim()
        if (field.required && value.length === 0) {
          errors[field.key] = "This field is required."
          break
        }
        if (value.length > 0) {
          if (field.minLength !== undefined && value.length < field.minLength) {
            errors[field.key] = `Enter at least ${field.minLength} character${
              field.minLength === 1 ? "" : "s"
            }.`
            break
          }
          if (field.maxLength !== undefined && value.length > field.maxLength) {
            errors[field.key] = `Use at most ${field.maxLength} character${
              field.maxLength === 1 ? "" : "s"
            }.`
            break
          }
          if (
            field.options &&
            field.options.length > 0 &&
            !field.options.some((option) => option.value === value)
          ) {
            errors[field.key] = "Choose a valid option."
          }
        }
        break
      }

      case "number":
      case "integer": {
        const text = asText(raw).trim()
        if (text.length === 0) {
          if (field.required) errors[field.key] = "Enter a number."
          break
        }
        const parsed = Number(text)
        if (!Number.isFinite(parsed)) {
          errors[field.key] = "Enter a valid number."
          break
        }
        if (field.type === "integer" && !Number.isInteger(parsed)) {
          errors[field.key] = "Enter a whole number."
          break
        }
        if (field.minimum !== undefined && parsed < field.minimum) {
          errors[field.key] = `Enter a value of at least ${field.minimum}.`
          break
        }
        if (field.maximum !== undefined && parsed > field.maximum) {
          errors[field.key] = `Enter a value of at most ${field.maximum}.`
          break
        }
        break
      }

      case "boolean":
        // A toggle always carries an explicit true/false answer, so `required`
        // never blocks submitting a deliberate "no".
        break

      case "multiselect": {
        const selected = asStringArray(raw)
        const minimum = Math.max(field.minItems ?? 0, field.required ? 1 : 0)
        if (selected.length < minimum) {
          if (field.required && field.minItems === undefined) {
            errors[field.key] = "Select at least one option."
          } else {
            errors[field.key] = `Select at least ${minimum} option${
              minimum === 1 ? "" : "s"
            }.`
          }
          break
        }
        if (field.maxItems !== undefined && selected.length > field.maxItems) {
          errors[field.key] = `Select at most ${field.maxItems} option${
            field.maxItems === 1 ? "" : "s"
          }.`
        }
        break
      }
    }
  }

  return errors
}

/**
 * Convert the draft into properly typed values for `replyForm`. Blank numeric
 * fields are omitted (there is no number to send); every other answerable
 * field is always present, and external link fields are excluded.
 */
export function normalizeFormAnswers(
  fields: FormQuestionField[],
  answers: FormDraft,
): FormAnswers {
  const result: FormAnswers = {}

  for (const field of fields) {
    if (field.type === "external") continue
    const raw = answers[field.key]

    switch (field.type) {
      case "string":
        result[field.key] = asText(raw).trim()
        break
      case "number":
      case "integer": {
        const text = asText(raw).trim()
        if (text.length === 0) break
        const parsed = Number(text)
        if (Number.isFinite(parsed)) result[field.key] = parsed
        break
      }
      case "boolean":
        result[field.key] =
          typeof raw === "boolean" ? raw : raw === "true"
        break
      case "multiselect":
        result[field.key] = asStringArray(raw)
        break
    }
  }

  return result
}
