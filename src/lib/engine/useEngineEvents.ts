import { useEffect, useRef } from "react"
import { onEngineEvent, type EngineEventLike } from "./eventBus"

/**
 * Subscribe a component to the engine event bus. Pass `types` to limit the
 * callback to specific engine event names. The handler always sees the latest
 * closure without resubscribing on every render.
 */
export function useEngineEvents(
  handler: (event: EngineEventLike) => void,
  types?: readonly string[],
): void {
  const handlerRef = useRef(handler)
  handlerRef.current = handler
  const key = types ? types.join("|") : ""
  const typesRef = useRef(types)
  typesRef.current = types

  useEffect(() => {
    const activeTypes = typesRef.current
    return onEngineEvent((event) => {
      if (activeTypes && activeTypes.length > 0) {
        if (!event.type || !activeTypes.includes(event.type)) return
      }
      handlerRef.current(event)
    })
  }, [key])
}
