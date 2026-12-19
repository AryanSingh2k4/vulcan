import { describe, expect, it } from "vitest"
import {
  isSameDirectory,
  normalizeDirectoryPath,
  parseSessionJson,
  pathBaseName,
  resolveImportedSessionId,
  safeExportFilename,
  serializeSessionExport,
  sessionTransferTitle,
  validateSessionTransfer,
  type SessionTransferData,
} from "./sessionTransfer"

const validPayload = {
  info: {
    id: "ses_abc123",
    projectID: "prj_xyz",
    title: "Fix auth flow",
    location: { directory: "/home/user/project" },
  },
  messages: [
    { id: "msg_1", type: "user", text: "Hello" },
    { id: "msg_2", type: "assistant", content: [] },
  ],
}

describe("safeExportFilename", () => {
  it("builds a .vulcan-session.json filename from the task title", () => {
    expect(safeExportFilename("Fix auth flow")).toBe("Fix auth flow.vulcan-session.json")
  })

  it("strips characters that are invalid in filenames", () => {
    expect(safeExportFilename('a/b\\c:d*e?f"g<h>i|j')).toBe("a b c d e f g h i j.vulcan-session.json")
  })

  it("collapses whitespace and trims leading/trailing dots", () => {
    expect(safeExportFilename("  ..My   task...  ")).toBe("My task.vulcan-session.json")
  })

  it("falls back when the title is empty or only invalid characters", () => {
    expect(safeExportFilename("")).toBe("vulcan-session.vulcan-session.json")
    expect(safeExportFilename("   ")).toBe("vulcan-session.vulcan-session.json")
    expect(safeExportFilename("???")).toBe("vulcan-session.vulcan-session.json")
  })

  it("avoids reserved Windows device names", () => {
    expect(safeExportFilename("CON")).toBe("CON-session.vulcan-session.json")
    expect(safeExportFilename("com1")).toBe("com1-session.vulcan-session.json")
  })

  it("caps very long titles", () => {
    const filename = safeExportFilename("x".repeat(200))
    expect(filename.endsWith(".vulcan-session.json")).toBe(true)
    expect(filename.length).toBeLessThanOrEqual(80 + ".vulcan-session.json".length)
  })
})

describe("serializeSessionExport", () => {
  it("pretty-prints the exact engine payload with two-space indentation", () => {
    const json = serializeSessionExport(validPayload)
    expect(json).toBe(JSON.stringify(validPayload, null, 2))
    expect(json).toContain('\n  "info": {')
    expect(JSON.parse(json)).toEqual(validPayload)
    expect(JSON.parse(json).info.id).toBe("ses_abc123")
  })
})

describe("directory comparison", () => {
  it("normalizes separators, trailing slashes and case", () => {
    expect(normalizeDirectoryPath("C:\\Users\\Ada\\Project\\")).toBe("c:/users/ada/project")
    expect(normalizeDirectoryPath("  /home/ada/project// ")).toBe("/home/ada/project")
  })

  it("detects the same folder across slash styles and case", () => {
    expect(isSameDirectory("C:\\Users\\Ada\\Project", "c:/users/ada/project/")).toBe(true)
    expect(isSameDirectory("/home/ada/project", "/home/ada/project/")).toBe(true)
    expect(isSameDirectory("/home/ada/project", "/home/ada/other")).toBe(false)
    expect(isSameDirectory("", "")).toBe(false)
    expect(isSameDirectory(undefined, "/home/ada/project")).toBe(false)
  })

  it("extracts the final path segment", () => {
    expect(pathBaseName("C:\\Users\\Ada\\session.vulcan-session.json")).toBe(
      "session.vulcan-session.json",
    )
    expect(pathBaseName("/home/ada/session.json")).toBe("session.json")
    expect(pathBaseName("")).toBe("")
  })
})

describe("validateSessionTransfer", () => {
  it("accepts a valid engine export payload", () => {
    const result = validateSessionTransfer(validPayload)
    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.data.info.id).toBe("ses_abc123")
      expect(result.data.messages).toHaveLength(2)
    }
  })

  it("accepts an export with no messages", () => {
    expect(validateSessionTransfer({ ...validPayload, messages: [] }).ok).toBe(true)
  })

  it("rejects non-object payloads", () => {
    expect(validateSessionTransfer(null)).toMatchObject({ ok: false })
    expect(validateSessionTransfer([])).toMatchObject({ ok: false })
    expect(validateSessionTransfer("nope")).toMatchObject({ ok: false })
  })

  it("reports missing or invalid info fields", () => {
    const missingInfo = validateSessionTransfer({ messages: [] })
    expect(missingInfo.ok).toBe(false)
    if (!missingInfo.ok) expect(missingInfo.error).toContain("info")

    const missingId = validateSessionTransfer({
      ...validPayload,
      info: { ...validPayload.info, id: "" },
    })
    expect(missingId.ok).toBe(false)
    if (!missingId.ok) expect(missingId.error).toContain("info.id")

    const missingProject = validateSessionTransfer({
      ...validPayload,
      info: { ...validPayload.info, projectID: 42 },
    })
    expect(missingProject.ok).toBe(false)
    if (!missingProject.ok) expect(missingProject.error).toContain("info.projectID")

    const missingLocation = validateSessionTransfer({
      ...validPayload,
      info: { id: "ses_1", projectID: "prj_1" },
    })
    expect(missingLocation.ok).toBe(false)
    if (!missingLocation.ok) expect(missingLocation.error).toContain("info.location")

    const missingDirectory = validateSessionTransfer({
      ...validPayload,
      info: { ...validPayload.info, location: { directory: "   " } },
    })
    expect(missingDirectory.ok).toBe(false)
    if (!missingDirectory.ok) expect(missingDirectory.error).toContain("info.location.directory")
  })

  it("reports missing or malformed messages", () => {
    const missingMessages = validateSessionTransfer({ info: validPayload.info })
    expect(missingMessages.ok).toBe(false)
    if (!missingMessages.ok) expect(missingMessages.error).toContain("messages")

    const notArray = validateSessionTransfer({ ...validPayload, messages: {} })
    expect(notArray.ok).toBe(false)

    const nonObjectMessage = validateSessionTransfer({ ...validPayload, messages: ["hi"] })
    expect(nonObjectMessage.ok).toBe(false)
    if (!nonObjectMessage.ok) expect(nonObjectMessage.error).toContain("Message 1")

    const missingMessageId = validateSessionTransfer({
      ...validPayload,
      messages: [{ type: "user" }],
    })
    expect(missingMessageId.ok).toBe(false)
    if (!missingMessageId.ok) expect(missingMessageId.error).toContain("missing an id")
  })
})

describe("parseSessionJson", () => {
  it("parses and validates a JSON export", () => {
    const result = parseSessionJson(JSON.stringify(validPayload))
    expect(result.ok).toBe(true)
  })

  it("reports empty files", () => {
    const result = parseSessionJson("   ")
    expect(result).toEqual({ ok: false, error: "The selected file is empty." })
  })

  it("reports invalid JSON with a readable message", () => {
    const result = parseSessionJson("{not json")
    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.error).toContain("not valid JSON")
    }
  })

  it("reports valid JSON that is not a session export", () => {
    const result = parseSessionJson('{"hello":"world"}')
    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.error).toContain("info")
    }
  })
})

describe("session transfer display helpers", () => {
  it("falls back to a generic title when the export has no title", () => {
    expect(sessionTransferTitle(validPayload as SessionTransferData)).toBe("Fix auth flow")
    expect(
      sessionTransferTitle({
        info: { ...validPayload.info, title: "  " },
        messages: [],
      }),
    ).toBe("Untitled session")
  })

  it("uses the engine-assigned session id when import returns a different one", () => {
    expect(resolveImportedSessionId({ id: "ses_new" }, "ses_old")).toBe("ses_new")
    expect(resolveImportedSessionId({ data: { id: "ses_wrapped" } }, "ses_old")).toBe(
      "ses_wrapped",
    )
    expect(resolveImportedSessionId({}, "ses_old")).toBe("ses_old")
    expect(resolveImportedSessionId(null, "ses_old")).toBe("ses_old")
  })
})
