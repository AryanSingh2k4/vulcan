import type { EngineStatus } from "../data/types"
import { inTauri, invoke } from "../tauri"

const configuredUrl = (import.meta.env.VITE_OPENCODE_URL as string | undefined)?.replace(
  /\/$/,
  "",
)

export async function detectEngine(): Promise<EngineStatus> {
  if (configuredUrl) {
    try {
      const response = await fetch(`${configuredUrl}/api/info`, {
        signal: AbortSignal.timeout(1400),
      })
      if (response.ok) {
        const info = (await response.json()) as { version?: string }
        return {
          connected: true,
          mode: "opencode",
          version: info.version,
          baseUrl: configuredUrl,
        }
      }
    } catch {
      // Fall through to the local desktop bridge or mock mode.
    }
  }

  if (inTauri()) {
    try {
      return await invoke<EngineStatus>("engine_status")
    } catch {
      // The desktop bridge is unavailable; keep the UI usable in mock mode.
    }
  }

  return { connected: false, mode: "mock" }
}

export interface OpenCodeEvent {
  type: string
  data?: unknown
}

export async function createEngineClient(baseUrl: string, headers?: Record<string, string>) {
  const { OpenCode } = await import("@opencode/client")
  return OpenCode.make({ baseUrl, headers })
}

export async function subscribeToEngine(
  client: Awaited<ReturnType<typeof createEngineClient>>,
  onEvent: (event: OpenCodeEvent) => void,
  signal?: AbortSignal,
) {
  const events = client.event.subscribe()
  for await (const event of events) {
    if (signal?.aborted) break
    onEvent(event as OpenCodeEvent)
  }
}

export const ENGINE_DEFAULT_PORT = 4096
export const ENGINE_DEFAULT_URL = `http://127.0.0.1:${ENGINE_DEFAULT_PORT}`
