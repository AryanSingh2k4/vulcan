import { describe, expect, it } from "vitest"
import type { FormQuestionField } from "../../lib/data/types"
import {
  initialFormAnswers,
  normalizeFormAnswers,
  validateFormAnswers,
} from "./form"

describe("initialFormAnswers", () => {
  it("uses defaults and empties for every answerable field type", () => {
    const fields: FormQuestionField[] = [
      { key: "name", type: "string", title: "Name", default: "Ada" },
      { key: "empty", type: "string", title: "Empty" },
      { key: "count", type: "integer", title: "Count", default: 3 },
      { key: "ratio", type: "number", title: "Ratio", default: "1.5" },
      { key: "missing", type: "number", title: "Missing" },
      { key: "confirm", type: "boolean", title: "Confirm", default: true },
      { key: "off", type: "boolean", title: "Off" },
      {
        key: "tags",
        type: "multiselect",
        title: "Tags",
        default: ["a", "b"],
      },
      {
        key: "link",
        type: "external",
        title: "Link",
        url: "https://example.com",
      },
    ]

    expect(initialFormAnswers(fields)).toEqual({
      name: "Ada",
      empty: "",
      count: "3",
      ratio: "1.5",
      missing: "",
      confirm: true,
      off: false,
      tags: ["a", "b"],
    })
  })

  it("filters non-string multiselect defaults", () => {
    const fields: FormQuestionField[] = [
      {
        key: "tags",
        type: "multiselect",
        title: "Tags",
        options: [
          { value: "a", label: "A" },
          { value: "b", label: "B" },
        ],
        default: ["b"] as unknown as string[],
      },
    ]
    expect(initialFormAnswers(fields).tags).toEqual(["b"])
  })
})

describe("validateFormAnswers", () => {
  it("accepts a valid draft", () => {
    const fields: FormQuestionField[] = [
      { key: "name", type: "string", title: "Name", required: true },
      {
        key: "env",
        type: "string",
        title: "Env",
        required: true,
        options: [
          { value: "dev", label: "Dev" },
          { value: "prod", label: "Prod" },
        ],
      },
      { key: "count", type: "integer", title: "Count", minimum: 1, maximum: 5 },
      { key: "confirm", type: "boolean", title: "Confirm", required: true },
      {
        key: "tags",
        type: "multiselect",
        title: "Tags",
        options: [
          { value: "a", label: "A" },
          { value: "b", label: "B" },
        ],
        minItems: 1,
        maxItems: 2,
      },
      { key: "link", type: "external", title: "Link", url: "https://example.com" },
    ]
    const errors = validateFormAnswers(fields, {
      name: "Ada",
      env: "dev",
      count: "3",
      confirm: false,
      tags: ["a"],
    })
    expect(errors).toEqual({})
  })

  it("reports required, length, and option errors for strings", () => {
    const fields: FormQuestionField[] = [
      { key: "name", type: "string", title: "Name", required: true },
      { key: "code", type: "string", title: "Code", minLength: 3, maxLength: 5 },
      {
        key: "env",
        type: "string",
        title: "Env",
        options: [{ value: "dev", label: "Dev" }],
      },
    ]
    const errors = validateFormAnswers(fields, {
      name: "   ",
      code: "ab",
      env: "prod",
    })
    expect(errors.name).toBe("This field is required.")
    expect(errors.code).toBe("Enter at least 3 characters.")
    expect(errors.env).toBe("Choose a valid option.")
  })

  it("reports maxLength errors", () => {
    const fields: FormQuestionField[] = [
      { key: "code", type: "string", title: "Code", maxLength: 2 },
    ]
    expect(validateFormAnswers(fields, { code: "abc" }).code).toBe(
      "Use at most 2 characters.",
    )
  })

  it("validates numeric fields and integer constraints", () => {
    const fields: FormQuestionField[] = [
      { key: "count", type: "integer", title: "Count", required: true, minimum: 1, maximum: 10 },
      { key: "ratio", type: "number", title: "Ratio", minimum: 0, maximum: 1 },
    ]

    expect(
      validateFormAnswers(fields, { count: "", ratio: "" }),
    ).toEqual({ count: "Enter a number." })

    expect(
      validateFormAnswers(fields, { count: "abc", ratio: "" }).count,
    ).toBe("Enter a valid number.")

    expect(
      validateFormAnswers(fields, { count: "1.5", ratio: "" }).count,
    ).toBe("Enter a whole number.")

    expect(
      validateFormAnswers(fields, { count: "0", ratio: "" }).count,
    ).toBe("Enter a value of at least 1.")

    expect(
      validateFormAnswers(fields, { count: "11", ratio: "" }).count,
    ).toBe("Enter a value of at most 10.")

    expect(
      validateFormAnswers(fields, { count: "3", ratio: "2" }).ratio,
    ).toBe("Enter a value of at most 1.")
  })

  it("validates multiselect min/max counts", () => {
    const fields: FormQuestionField[] = [
      { key: "required", type: "multiselect", title: "Required", required: true },
      { key: "bounded", type: "multiselect", title: "Bounded", minItems: 2, maxItems: 2 },
    ]

    expect(
      validateFormAnswers(fields, { required: [], bounded: ["a", "b"] }).required,
    ).toBe("Select at least one option.")

    expect(
      validateFormAnswers(fields, { required: ["a"], bounded: ["a"] }).bounded,
    ).toBe("Select at least 2 options.")

    expect(
      validateFormAnswers(fields, { required: ["a"], bounded: ["a", "b", "c"] }).bounded,
    ).toBe("Select at most 2 options.")
  })

  it("ignores external fields and allows unset optional fields", () => {
    const fields: FormQuestionField[] = [
      { key: "note", type: "string", title: "Note" },
      { key: "ratio", type: "number", title: "Ratio" },
      { key: "link", type: "external", title: "Link", required: true, url: "https://x.test" },
    ]
    expect(
      validateFormAnswers(fields, { note: "", ratio: "" }),
    ).toEqual({})
  })
})

describe("normalizeFormAnswers", () => {
  it("converts drafts to typed answers and excludes external fields", () => {
    const fields: FormQuestionField[] = [
      { key: "name", type: "string", title: "Name" },
      { key: "count", type: "integer", title: "Count" },
      { key: "ratio", type: "number", title: "Ratio" },
      { key: "confirm", type: "boolean", title: "Confirm" },
      { key: "optionalNumber", type: "number", title: "Optional" },
      { key: "tags", type: "multiselect", title: "Tags" },
      { key: "link", type: "external", title: "Link", url: "https://example.com" },
    ]

    expect(
      normalizeFormAnswers(fields, {
        name: "  Ada  ",
        count: "4",
        ratio: "1.25",
        confirm: true,
        optionalNumber: "   ",
        tags: ["a", "b"],
      }),
    ).toEqual({
      name: "Ada",
      count: 4,
      ratio: 1.25,
      confirm: true,
      tags: ["a", "b"],
    })
  })

  it("sends false booleans and empty selections explicitly", () => {
    const fields: FormQuestionField[] = [
      { key: "confirm", type: "boolean", title: "Confirm" },
      { key: "tags", type: "multiselect", title: "Tags" },
    ]
    expect(
      normalizeFormAnswers(fields, { confirm: false, tags: [] }),
    ).toEqual({ confirm: false, tags: [] })
  })

  it("omits numeric fields that are not finite", () => {
    const fields: FormQuestionField[] = [
      { key: "count", type: "integer", title: "Count" },
      { key: "ratio", type: "number", title: "Ratio" },
    ]
    expect(
      normalizeFormAnswers(fields, { count: "nope", ratio: "" }),
    ).toEqual({})
  })
})
