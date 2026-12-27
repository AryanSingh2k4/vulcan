import type { Plugin } from "@opencode/plugin/tui"
import { activityCalendar } from "@opencode/util/activity-calendar"
import { createMemo, createResource, createSignal, For, Show } from "solid-js"
import { useTheme } from "../../context/theme"
import { tint } from "../../theme/color"
import { useTerminalDimensions } from "../../util/terminal-dimensions"
import { buckets, history, plot } from "./token-history"

export function TokensPage(props: { context: Plugin.Context; onClose: () => void }) {
  const theme = useTheme()
  const dimensions = useTerminalDimensions()
  const width = () => Math.max(12, Math.min(110, dimensions().width - 8))
  const [view, setView] = createSignal("Tiles")
  const [range, setRange] = createSignal(365)
  const [offset, setOffset] = createSignal(0)
  const now = new Date()
  const [result] = createResource(() =>
    props.context.client.experimental.session.stats({
      from: history(now, 365, [])[0].time,
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC",
      tools: "none",
    }),
  )
  const days = createMemo(() => history(now, range(), result()?.dailyTokens ?? []))
  const total = () => days().reduce((sum, d) => sum + d.tokens, 0)
  const calendar = createMemo(() =>
    activityCalendar({
      activity: days().map((d) => ({ date: d.date, steps: d.tokens })),
      from: days()[0].time,
      to: now.getTime() + 1,
      maxWeeks: 53,
    }),
  )
  const columns = createMemo(() => buckets(days(), width()))
  const points = createMemo(() => columns().map((d) => d.tokens))
  const selected = createMemo(() =>
    view() === "Tiles" ? days().map((d) => ({ from: d.date, to: d.date, tokens: d.tokens })) : columns(),
  )
  const index = () => Math.max(0, selected().length - 1 - offset())
  const current = createMemo(() => selected()[index()])
  const shades = createMemo(() => [
    theme.text.muted,
    ...[0.3, 0.5, 0.75, 1].map((a) => tint(theme.background.base, theme.categorical[0][200], a)),
  ])
  const spacing = () => (calendar().weeks.length * 2 + 2 <= width() ? 2 : 1)
  const groups = createMemo(() => {
    const size = Math.floor((width() - 2) / spacing())
    return Array.from({ length: Math.ceil(calendar().weeks.length / size) }, (_, i) =>
      calendar().weeks.slice(i * size, (i + 1) * size),
    )
  })
  props.context.keymap.layer(() => ({
    commands: [
      { bind: "escape", title: "Back", run: props.onClose },
      ...["Tiles", "Graph", "Bars"].map((name) => ({
        bind: name[0].toLowerCase(),
        title: name,
        run() {
          setView(name)
          setOffset(0)
        },
      })),
      ...[30, 90, 365].map((days, i) => ({
        bind: String(i + 1),
        title: days + " days",
        run() {
          setRange(days)
          setOffset(0)
        },
      })),
      {
        bind: "left",
        title: "Earlier",
        run() {
          setOffset((n) => Math.min(n + 1, selected().length - 1))
        },
      },
      {
        bind: "right",
        title: "Later",
        run() {
          setOffset((n) => Math.max(n - 1, 0))
        },
      },
    ],
  }))
  return (
    <box width="100%" height="100%" backgroundColor={theme.background.base}>
      <scrollbox
        flexGrow={1}
        contentOptions={{ alignItems: "center", justifyContent: "center", minHeight: "100%", padding: 1 }}
      >
        <box width={width()} gap={1} flexShrink={0}>
          <text fg={theme.text.base}>
            opencode / tokens · {view()} · {range()} days
          </text>
          <Show
            when={!result.error}
            fallback={
              <text fg={theme.text.feedback.error.base}>Could not load token history. Reopen /tokens to retry.</text>
            }
          >
            <Show when={result()} fallback={<text fg={theme.text.muted}>Loading token history…</text>}>
              <Show
                when={result()?.dailyTokens}
                fallback={<text fg={theme.text.muted}>Update the OpenCode server for daily token history.</text>}
              >
                <text fg={theme.text.base}>
                  {total().toLocaleString()} tokens · {days()[0].date} → {days().at(-1)!.date}
                </text>
                <Show
                  when={view() === "Tiles"}
                  fallback={
                    <box>
                      <text fg={theme.text.muted}>
                        Peak {Math.max(...points()).toLocaleString()} · {Math.ceil(range() / width())} day(s) per column
                      </text>
                      <text fg={theme.categorical[0][200]}>{plot(points(), 9, view() === "Bars").join("\n")}</text>
                      <text fg={theme.text.base}>{" ".repeat(index())}▲</text>
                    </box>
                  }
                >
                  <For each={groups()}>
                    {(weeks) => (
                      <box>
                        <text fg={theme.text.muted}>{"  " + monthLabels(weeks, spacing())}</text>
                        <For each={["M", "T", "W", "T", "F", "S", "S"]}>
                          {(day, i) => (
                            <box flexDirection="row" height={1}>
                              <text fg={theme.text.muted}>{day + " "}</text>
                              <For each={weeks}>
                                {(week) => {
                                  const cell = week[i()]
                                  return (
                                    <text
                                      fg={
                                        cell.date === current().from
                                          ? theme.text.base
                                          : shades()[Math.max(0, cell.level)]
                                      }
                                    >
                                      {(cell.level < 0
                                        ? " "
                                        : cell.date === current().from
                                          ? "◆"
                                          : cell.level
                                            ? "■"
                                            : "·"
                                      ).padEnd(spacing())}
                                    </text>
                                  )
                                }}
                              </For>
                            </box>
                          )}
                        </For>
                      </box>
                    )}
                  </For>
                  <text fg={theme.text.muted}>
                    Less <For each={shades()}>{(color) => <span style={{ fg: color }}>■ </span>}</For>More
                  </text>
                </Show>
                <text fg={theme.text.base}>
                  {current().from}
                  {current().from === current().to ? "" : " → " + current().to} · {current().tokens.toLocaleString()}{" "}
                  tokens
                </text>
                <text fg={theme.text.muted}>Includes input, output, reasoning and cache reads/writes</text>
              </Show>
            </Show>
          </Show>
          <text fg={theme.text.base}>t tiles g graph b bars ← → inspect</text>
          <text fg={theme.text.muted}>1 30d 2 90d 3 365d esc back</text>
        </box>
      </scrollbox>
    </box>
  )
}

function monthLabels(weeks: ReturnType<typeof activityCalendar>["weeks"], spacing: number) {
  const labels = new Intl.DateTimeFormat("en", { month: "short", timeZone: "UTC" })
  const width = weeks.length * spacing
  return weeks.reduce((line, week, i) => {
    const start = i * spacing
    if (start < line.length || start + 3 > width) return line
    const thursday = week[3].date
    if (i && thursday.slice(0, 7) === weeks[i - 1][3].date.slice(0, 7)) return line
    return line.padEnd(start) + labels.format(new Date(thursday))
  }, "")
}
