import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import {
  DEFAULT_UI_FONT_SIZE,
  MAX_UI_FONT_SIZE,
  MIN_UI_FONT_SIZE,
  UI_FONT_SIZE_STORAGE_KEY,
  normalizeUiFontSize,
  readStoredUiFontSize,
} from "./fontSize"

interface FakeStorage {
  getItem: (key: string) => string | null
  setItem: (key: string, value: string) => void
  removeItem: (key: string) => void
  clear: () => void
}

function createStorage(initial: Record<string, string> = {}): FakeStorage {
  const values = new Map(Object.entries(initial))
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => {
      values.set(key, value)
    },
    removeItem: (key) => {
      values.delete(key)
    },
    clear: () => {
      values.clear()
    },
  }
}

function stubWindow(storage: FakeStorage): void {
  vi.stubGlobal("window", { localStorage: storage })
}

function storedFontSize(value?: string): number {
  stubWindow(createStorage(value === undefined ? {} : { [UI_FONT_SIZE_STORAGE_KEY]: value }))
  return readStoredUiFontSize()
}

beforeEach(() => {
  vi.unstubAllGlobals()
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe("normalizeUiFontSize", () => {
  it("clamps values into the readable range and rounds fractions", () => {
    expect(normalizeUiFontSize(MIN_UI_FONT_SIZE)).toBe(12)
    expect(normalizeUiFontSize(MAX_UI_FONT_SIZE)).toBe(20)
    expect(normalizeUiFontSize(16)).toBe(16)
    expect(normalizeUiFontSize(11)).toBe(12)
    expect(normalizeUiFontSize(25)).toBe(20)
    expect(normalizeUiFontSize(14.4)).toBe(14)
    expect(normalizeUiFontSize(14.6)).toBe(15)
  })

  it("falls back to the default for non-numbers and non-finite values", () => {
    expect(normalizeUiFontSize(undefined)).toBe(DEFAULT_UI_FONT_SIZE)
    expect(normalizeUiFontSize(null)).toBe(DEFAULT_UI_FONT_SIZE)
    expect(normalizeUiFontSize("16")).toBe(DEFAULT_UI_FONT_SIZE)
    expect(normalizeUiFontSize(Number.NaN)).toBe(DEFAULT_UI_FONT_SIZE)
    expect(normalizeUiFontSize(Number.POSITIVE_INFINITY)).toBe(DEFAULT_UI_FONT_SIZE)
  })
})

describe("readStoredUiFontSize", () => {
  it("defaults to 14 when nothing is stored", () => {
    expect(DEFAULT_UI_FONT_SIZE).toBe(14)
    expect(storedFontSize()).toBe(14)
  })

  it("migrates legacy values below 12 to the default", () => {
    expect(storedFontSize("10")).toBe(14)
    expect(storedFontSize("11")).toBe(14)
    expect(storedFontSize("0")).toBe(14)
    expect(storedFontSize("-4")).toBe(14)
  })

  it("accepts values in the 12..20 range, rounding and clamping them", () => {
    expect(storedFontSize("12")).toBe(12)
    expect(storedFontSize("14")).toBe(14)
    expect(storedFontSize("20")).toBe(20)
    expect(storedFontSize("13.6")).toBe(14)
    expect(storedFontSize("21")).toBe(20)
    expect(storedFontSize("99")).toBe(20)
  })

  it("falls back to the default for invalid stored values", () => {
    expect(storedFontSize("")).toBe(14)
    expect(storedFontSize("   ")).toBe(14)
    expect(storedFontSize("abc")).toBe(14)
    expect(storedFontSize("NaN")).toBe(14)
    expect(storedFontSize("Infinity")).toBe(14)
  })

  it("falls back to the default when storage access throws", () => {
    stubWindow({
      ...createStorage(),
      getItem: () => {
        throw new Error("storage disabled")
      },
    })

    expect(readStoredUiFontSize()).toBe(14)
  })
})
