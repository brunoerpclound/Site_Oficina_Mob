const brasilia = "America/Sao_Paulo"
const inputFormat = new Intl.DateTimeFormat("en-CA", {
  timeZone: brasilia, year: "numeric", month: "2-digit", day: "2-digit",
  hour: "2-digit", minute: "2-digit", hourCycle: "h23",
})
const displayFormat = new Intl.DateTimeFormat("pt-BR", {
  timeZone: brasilia, dateStyle: "short", timeStyle: "short",
})

export function brasiliaInput(value: string | number): string {
  const parts = Object.fromEntries(inputFormat.formatToParts(new Date(value)).map(part => [part.type, part.value]))
  return `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}`
}

export function brasiliaDate(value: string): string {
  return displayFormat.format(new Date(value))
}

export function parseBrasiliaTime(value: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return null
  const utc = Date.parse(value + "Z")
  if (!Number.isFinite(utc) || new Date(utc).toISOString().slice(0, 16) !== value) return null
  let candidate = utc
  for (let i = 0; i < 3; i++) {
    if (!Number.isFinite(candidate)) return null
    const local = brasiliaInput(candidate)
    if (local === value) {
      const instant = new Date(candidate).toISOString()
      return instant.length === 24 ? instant : null
    }
    candidate += utc - Date.parse(local + "Z")
  }
  return null
}
