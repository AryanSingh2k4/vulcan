import { SessionTurn } from "@opencode/util/session-turn"
import { lastAssistantWithUsage } from "@opencode/client/solid"
import { createMemo, createSignal, onCleanup, onMount } from "solid-js"
import { useData } from "../../context/data"
import { useTheme } from "../../context/theme"
import { cacheWindow, cpuPercent, meter, systemSample } from "./telemetry"

export function PromptMeters(props: { sessionID?: string }) {
  const data = useData()
  const theme = useTheme()
  const [width, setWidth] = createSignal(0)
  const [now, setNow] = createSignal(Date.now())
  const [sample, setSample] = createSignal(systemSample())
  const [cpu, setCpu] = createSignal<number>()
  onMount(() => {
    const timer = setInterval(() => {
      const next = systemSample()
      setCpu(cpuPercent(sample(), next))
      setSample(next)
      setNow(Date.now())
    }, 1000)
    onCleanup(() => clearInterval(timer))
  })
  const cache = createMemo(() => {
    const id = props.sessionID
    if (!id) return
    const session = data.session.get(id)
    if (!session) return
    const last = lastAssistantWithUsage(data.session.message.list(id), session.revert?.messageID)
    if (!last) return
    const model = data.location.model
      .list(session.location)
      ?.find((m) => m.id === last.model.id && m.providerID === last.model.providerID)
    const { input, cache } = last.tokens
    const prompt = input + cache.read + cache.write
    if (!prompt) return
    const supported = cache.read + cache.write > 0 || model?.cost?.some((t) => t.cache.read > 0 || t.cache.write > 0)
    if (!supported) return
    return {
      rate: SessionTurn.cacheHitPercent(last.tokens),
      read: cache.read,
      write: cache.write,
      provider: last.model.providerID,
      ttl: model?.settings?.cache?.ttl,
      time: last.time.created,
    }
  })
  const live = createMemo(() => {
    const c = cache()
    if (!c) return "—"
    if (!c.read && !c.write) return "miss"
    const state = cacheWindow(c.provider, c.ttl, now() - c.time)
    if (!state) {
      const age = Math.max(0, Math.floor((now() - c.time) / 1000))
      const elapsed = age < 60 ? age + "s" : age < 3600 ? Math.floor(age / 60) + "m" : Math.floor(age / 3600) + "h"
      return (c.read ? "hit " : "write ") + elapsed + " ago · TTL ?"
    }
    return state.label + (width() >= 92 ? " " + meter(state.percent, false) : "")
  })
  const compact = () => width() < 92
  return (
    <box
      width="100%"
      flexShrink={0}
      onSizeChange={function () {
        setWidth(this.width)
      }}
    >
      <text fg={theme.text.muted}>
        Cache {meter(cache()?.rate, compact())} Live <span style={{ fg: theme.text.base }}>{live()}</span> CPU{" "}
        {meter(cpu(), compact())} RAM {meter(sample().ram, compact())}
      </text>
    </box>
  )
}
