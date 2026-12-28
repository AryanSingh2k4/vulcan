import { expect, test } from "bun:test"
import { createAppFixture } from "./fixture/app"
import { directory, json } from "./fixture/tui-client"

test("chat meters show the last prompt's cache hit rate, estimated lifetime and system usage", async () => {
  const sessionID = "ses_meters"
  const model = { id: "model", providerID: "anthropic" }
  const tokens = { input: 10, output: 15, reasoning: 2, cache: { read: 80, write: 10 } }
  await using setup = await createAppFixture({
    width: 136,
    args: { sessionID },
    fetch(url) {
      const created = Date.now() - 1000
      if (url.pathname === "/api/session/" + sessionID)
        return json({
          data: {
            id: sessionID,
            title: "Meter test",
            projectID: "project",
            agent: "build",
            location: { directory },
            model,
            tokens,
            cost: 0,
            time: { created, updated: created },
          },
        })
      if (url.pathname === "/api/session/" + sessionID + "/message")
        return json({
          data: [
            { id: "msg_1", type: "user", text: "test", time: { created } },
            {
              id: "msg_2",
              type: "assistant",
              model,
              agent: "build",
              tokens,
              cost: 0,
              content: [],
              time: { created, completed: created + 1 },
            },
          ],
          cursor: {},
        })
      if (url.pathname.endsWith("/permission") || url.pathname.endsWith("/inbox")) return json({ data: [] })
    },
  })
  await setup.ready
  await setup.waitForFrame((frame) => frame.includes("~warm") && frame.includes("RAM"))
  const frame = setup.captureCharFrame()
  expect(frame).toMatch(/Cache (?:[█░]+ )?80%/)
  expect(frame).toContain("~warm 4:")
  expect(frame).toContain("CPU")
  expect(frame).toContain("RAM")
})
