import type { EngineStatus } from "../data/types"

/** Pty.Info as returned by the OpenCode engine. */
export interface PtySession {
  id: string
  title: string
  command: string
  args: string[]
  cwd: string
  status: "running" | "exited"
  pid: number
  exitCode?: number
}

export interface PtySize {
  rows: number
  cols: number
}

function authHeader(password?: string): Record<string, string> {
  if (!password) return {}
  try {
    return { Authorization: `Basic ${btoa(`opencode:${password}`)}` }
  } catch {
    return {}
  }
}

function engineUrl(engine: EngineStatus, path: string, directory: string): URL {
  const base = engine.baseUrl ?? "http://127.0.0.1:4319"
  const url = new URL(path, base)
  url.searchParams.set("location[directory]", directory)
  return url
}

async function request<T>(
  engine: EngineStatus,
  path: string,
  directory: string,
  init: RequestInit = {},
): Promise<T> {
  const url = engineUrl(engine, path, directory)
  const response = await fetch(url, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...authHeader(engine.password),
      ...(init.headers ?? {}),
    },
  })
  if (!response.ok) {
    const text = await response.text().catch(() => "")
    throw new Error(`PTY ${init.method ?? "GET"} ${path} failed (${response.status})${text ? `: ${text}` : ""}`)
  }
  if (response.status === 204) return undefined as T
  return (await response.json()) as T
}

export async function ptyCreate(
  engine: EngineStatus,
  directory: string,
  size: PtySize,
): Promise<PtySession> {
  const payload = await request<{ data: PtySession }>(engine, "/api/pty", directory, {
    method: "POST",
    body: JSON.stringify({ cwd: directory, title: "Terminal", size }),
  })
  return payload.data
}

export async function ptyUpdateSize(
  engine: EngineStatus,
  directory: string,
  ptyID: string,
  size: PtySize,
): Promise<void> {
  await request(engine, `/api/pty/${encodeURIComponent(ptyID)}`, directory, {
    method: "PUT",
    body: JSON.stringify({ size }),
  })
}

export async function ptyRemove(
  engine: EngineStatus,
  directory: string,
  ptyID: string,
): Promise<void> {
  await request(engine, `/api/pty/${encodeURIComponent(ptyID)}`, directory, {
    method: "DELETE",
  })
}

export async function ptyConnectTicket(
  engine: EngineStatus,
  directory: string,
  ptyID: string,
): Promise<{ ticket: string; expires_in: number }> {
  const payload = await request<{ data: { ticket: string; expires_in: number } }>(
    engine,
    `/api/pty/${encodeURIComponent(ptyID)}/connect-token`,
    directory,
    { method: "POST", headers: { "x-opencode-ticket": "1" } },
  )
  return payload.data
}

export function ptyConnectUrl(
  engine: EngineStatus,
  directory: string,
  ptyID: string,
  ticket: string,
  cursor?: number,
): string {
  const base = engine.baseUrl ?? "http://127.0.0.1:4319"
  const url = new URL(`/api/pty/${encodeURIComponent(ptyID)}/connect`, base)
  url.protocol = url.protocol === "https:" ? "wss:" : "ws:"
  url.searchParams.set("location[directory]", directory)
  url.searchParams.set("ticket", ticket)
  if (typeof cursor === "number" && Number.isFinite(cursor)) {
    url.searchParams.set("cursor", String(cursor))
  }
  return url.toString()
}
