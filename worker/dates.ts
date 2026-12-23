/**
 * Every date decision in Synapse — what "today" is, whether a streak broke,
 * whether a challenge has been released — is made in the user's own timezone,
 * on the server, from the zone stored on their profile. A client clock is
 * never trusted for any of it.
 */

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/

/** The calendar date in `timezone` right now, as YYYY-MM-DD. */
export function userToday(timezone: string, now: Date = new Date()): string {
  return formatInZone(now, timezone)
}

export function formatInZone(instant: Date, timezone: string): string {
  let parts: Intl.DateTimeFormatPart[]
  try {
    parts = new Intl.DateTimeFormat('en-US', {
      timeZone: timezone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(instant)
  } catch {
    // An unknown or malformed zone must not break the daily challenge.
    parts = new Intl.DateTimeFormat('en-US', {
      timeZone: 'UTC',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(instant)
  }

  const get = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((p) => p.type === type)?.value ?? '01'

  return `${get('year')}-${get('month')}-${get('day')}`
}

export function isValidTimezone(timezone: string): boolean {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: timezone })
    return true
  } catch {
    return false
  }
}

/** Shift a YYYY-MM-DD date by whole days. Pure calendar arithmetic, no zones. */
export function addDays(date: string, days: number): string {
  const d = parseDate(date)
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}

/** Whole days from `from` to `to`. Negative when `to` is earlier. */
export function daysBetween(from: string, to: string): number {
  const ms = parseDate(to).getTime() - parseDate(from).getTime()
  return Math.round(ms / 86_400_000)
}

export function isDateString(value: unknown): value is string {
  return typeof value === 'string' && ISO_DATE.test(value)
}

function parseDate(date: string): Date {
  if (!ISO_DATE.test(date)) throw new Error(`Not a YYYY-MM-DD date: ${date}`)
  return new Date(`${date}T00:00:00.000Z`)
}

/** An inclusive run of dates, oldest first. Used for the completion calendar. */
export function dateRange(endDate: string, days: number): string[] {
  const out: string[] = []
  for (let i = days - 1; i >= 0; i--) out.push(addDays(endDate, -i))
  return out
}
