const currencyFormatter = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
})

const numberFormatter = new Intl.NumberFormat("id-ID")

const dayFormatter = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
})

const dayMonthFormatter = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  timeZone: "UTC",
})

const zoneLabels: Record<string, string> = {
  "Asia/Jakarta": "WIB",
  "Asia/Makassar": "WITA",
  "Asia/Jayapura": "WIT",
}

export function formatCurrency(amount: number): string {
  return currencyFormatter.format(amount)
}

export function formatNumber(value: number): string {
  return numberFormatter.format(value)
}

export function formatDate(value: string): string {
  return dayFormatter.format(new Date(`${value.slice(0, 10)}T00:00:00Z`))
}

export function formatDateTime(
  value: string,
  timeZone = "Asia/Jakarta"
): string {
  const formatter = new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone,
  })
  const label = zoneLabels[timeZone] ?? timeZone
  return `${formatter.format(new Date(value))} ${label}`
}

export function formatDateRange(startDate: string, endDate: string): string {
  if (!endDate || startDate === endDate) {
    return formatDate(startDate)
  }

  const start = new Date(`${startDate}T00:00:00Z`)
  const end = new Date(`${endDate}T00:00:00Z`)
  const sameMonth =
    start.getUTCMonth() === end.getUTCMonth() &&
    start.getUTCFullYear() === end.getUTCFullYear()

  if (sameMonth) {
    return `${dayMonthFormatter.format(start)}–${dayFormatter.format(end)}`
  }

  return `${dayMonthFormatter.format(start)} – ${dayFormatter.format(end)}`
}

export function toDateTimeInput(value: string): string {
  return value.slice(0, 16)
}

/** Splits a `YYYY-MM-DDTHH:mm` value into date and time parts, defaulting the time to 09:00. */
export function splitDateTime(value: string) {
  return {
    date: value.slice(0, 10),
    time: value.slice(11, 16) || "09:00",
  }
}

/** Joins date and time parts into a `YYYY-MM-DDTHH:mm` value, defaulting the time to 09:00. */
export function joinDateTime(date: string, time: string) {
  return `${date}T${time || "09:00"}`
}

/**
 * Parses a local `YYYY-MM-DD` or `YYYY-MM-DDTHH:mm` value and returns its ISO instant.
 *
 * `edge` picks the untitled parts of a date-only value and seconds/milliseconds, so a filter's
 * upper bound includes the whole final minute (`"end"`) rather than stopping at its first second.
 */
export function localDateTimeToIso(
  value: string,
  edge: "start" | "end" = "start"
): string | undefined {
  const [year, month, day] = value.slice(0, 10).split("-").map(Number)
  if (!year || !month || !day) return undefined

  const timeMatch = /T(\d{2}):(\d{2})/.exec(value)
  const hour = timeMatch ? Number(timeMatch[1]) : edge === "end" ? 23 : 0
  const minute = timeMatch ? Number(timeMatch[2]) : edge === "end" ? 59 : 0
  const date = new Date(
    year,
    month - 1,
    day,
    hour,
    minute,
    edge === "end" ? 59 : 0,
    edge === "end" ? 999 : 0
  )
  return Number.isNaN(date.getTime()) ? undefined : date.toISOString()
}

export function formatDistance(distanceKm: number): string {
  const value = Number.isInteger(distanceKm)
    ? distanceKm.toString()
    : distanceKm.toFixed(2).replace(/0+$/, "").replace(/\.$/, "")
  return `${value} km`
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/)
  const first = parts[0]?.[0] ?? ""
  const last = parts.length > 1 ? (parts[parts.length - 1]?.[0] ?? "") : ""
  return `${first}${last}`.toUpperCase()
}
