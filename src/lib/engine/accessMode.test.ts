import { afterEach, describe, expect, it, vi } from "vitest"
import { readAccessMode, writeAccessMode } from "./accessMode"

const STORAGE_KEY = "vulcan:access-mode"

function createStorage() {
  const values = new Map<string, string>()
  return {
    values,
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => {
      values.set(key, value)
    },
    removeItem: (key: string) => {
      values.delete(key)
    },
  }
}

function stubStorage(
  values: Map<string, string> = new Map(),
): ReturnType<typeof createStorage> {
  const storage = createStorage()
  for (const [key, value] of values) storage.values.set(key, value)
  vi.stubGlobal("window", { localStorage: storage })
  return storage
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe("readAccessMode", () => {
  it('defaults to "ask" when nothing is stored', () => {
    stubStorage()
    expect(readAccessMode()).toBe("ask")
  })

  it('falls back to "ask" for garbage values', () => {
    stubStorage(new Map([[STORAGE_KEY, "yolo"]]))
    expect(readAccessMode()).toBe("ask")

    stubStorage(new Map([[STORAGE_KEY, ""]]))
    expect(readAccessMode()).toBe("ask")
  })

  it('falls back to "ask" when storage access throws', () => {
    vi.stubGlobal("window", {
      localStorage: {
        getItem: () => {
          throw new Error("storage disabled")
        },
      },
    })

    expect(readAccessMode()).toBe("ask")
  })
})

describe("writeAccessMode", () => {
  it('round-trips "full" through localStorage', () => {
    const storage = stubStorage()

    writeAccessMode("full")

    expect(storage.values.get(STORAGE_KEY)).toBe("full")
    expect(readAccessMode()).toBe("full")
  })

  it('round-trips "ask" through localStorage', () => {
    stubStorage(new Map([[STORAGE_KEY, "full"]]))

    writeAccessMode("ask")

    expect(readAccessMode()).toBe("ask")
  })

  it("does not throw when storage is unavailable", () => {
    vi.stubGlobal("window", {
      localStorage: {
        setItem: () => {
          throw new Error("quota exceeded")
        },
      },
    })

    expect(() => writeAccessMode("full")).not.toThrow()
  })
})
