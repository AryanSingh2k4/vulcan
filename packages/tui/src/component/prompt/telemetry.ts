import { cpus, freemem, totalmem } from "node:os"

export function systemSample() {
  const times = cpus().reduce(
    (sum, cpu) => {
      sum.idle += cpu.times.idle
      sum.total += Object.values(cpu.times).reduce((n, v) => n + v, 0)
      return sum
    },
    { total: 0, idle: 0 },
  )
  const memory = totalmem()
  return { ...times, ram: memory ? Math.round(100 * (1 - freemem() / memory)) : undefined }
}

export function cpuPercent(before: ReturnType<typeof systemSample>, after: ReturnType<typeof systemSample>) {
  const elapsed = after.total - before.total
  const idle = after.idle - before.idle
  if (elapsed <= 0 || idle < 0 || idle > elapsed) return
  return Math.round(100 * (1 - idle / elapsed))
}

export function cacheWindow(provider: string, ttl: string | undefined, age: number) {
  const units: Record<string, number> = { ms: 1, s: 1000, m: 60000, h: 3600000, d: 86400000 }
  const match = ttl?.match(/^(\d+(?:\.\d+)?)(ms|s|m|h|d)$/)
  const duration = match ? Number(match[1]) * units[match[2]] : !ttl && provider === "anthropic" ? 300000 : undefined
  if (!duration || age < 0) return
  const seconds = Math.max(0, Math.ceil((duration - age) / 1000))
  return {
    percent: Math.round((100 * Math.max(0, duration - age)) / duration),
    label: seconds ? "~warm " + Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0") : "~expired",
  }
}

export function meter(value: number | undefined, compact: boolean) {
  if (value === undefined) return "—"
  const count = Math.round(Math.max(0, Math.min(100, value)) / 20)
  return (compact ? "" : "█".repeat(count) + "░".repeat(5 - count) + " ") + value + "%"
}
