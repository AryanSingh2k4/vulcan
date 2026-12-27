export function history(now: Date, count: number, activity: readonly { date: string; tokens: number }[]) {
  const totals = new Map(activity.map((day) => [day.date, day.tokens ?? 0]))
  return Array.from({ length: count }, (_, i) => {
    const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() - count + i + 1)
    const date = [
      day.getFullYear(),
      String(day.getMonth() + 1).padStart(2, "0"),
      String(day.getDate()).padStart(2, "0"),
    ].join("-")
    return { date, time: day.getTime(), tokens: totals.get(date) ?? 0 }
  })
}

export function buckets(days: ReturnType<typeof history>, width: number) {
  const size = Math.ceil(days.length / width)
  return Array.from({ length: Math.ceil(days.length / size) }, (_, i) => {
    const group = days.slice(i * size, (i + 1) * size)
    return { from: group[0].date, to: group.at(-1)!.date, tokens: group.reduce((sum, day) => sum + day.tokens, 0) }
  })
}

export function plot(values: number[], height: number, bars: boolean) {
  const peak = Math.max(1, ...values)
  const points = values.map((value) =>
    bars
      ? value === 0
        ? 0
        : Math.max(1, Math.round((value / peak) * height))
      : 1 + Math.round((value / peak) * (height - 1)),
  )
  return Array.from({ length: height }, (_, i) => {
    const y = height - i
    return points
      .map((point, x) => {
        if (bars) return point >= y ? "█" : " "
        if (point === y) return "●"
        const previous = points[x - 1] ?? point
        if (y > Math.min(previous, point) && y < Math.max(previous, point)) return "│"
        if (y === previous && previous !== point) return point > previous ? "╯" : "╮"
        return " "
      })
      .join("")
  })
}
