/**
 * Lightweight fan-out for engine events.
 *
 * The store owns the single engine subscription and processes core events
 * (messages, tools, permissions, needs). It also forwards every event here so
 * feature views such as jobs, context usage, permissions, secrets and
 * integrations can refresh themselves without adding state to the central
 * store.
 */
export interface EngineEventLike {
  type?: string
  data?: any
  [key: string]: any
}

type Listener = (event: EngineEventLike) => void

const listeners = new Set<Listener>()

export function onEngineEvent(listener: Listener): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function emitEngineEvent(event: unknown): void {
  const typed = (event ?? {}) as EngineEventLike
  for (const listener of Array.from(listeners)) {
    try {
      listener(typed)
    } catch {
      // A failing listener must never break the engine event stream.
    }
  }
}
