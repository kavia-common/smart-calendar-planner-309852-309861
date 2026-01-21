import dayjs from 'dayjs'
import isoWeek from 'dayjs/plugin/isoWeek'
import isBetween from 'dayjs/plugin/isBetween'
import duration from 'dayjs/plugin/duration'
import advancedFormat from 'dayjs/plugin/advancedFormat'

dayjs.extend(isoWeek)
dayjs.extend(isBetween)
dayjs.extend(duration)
dayjs.extend(advancedFormat)

export type ViewMode = 'month' | 'week' | 'day'

export type ISODate = string // YYYY-MM-DD
export type ISODateTime = string // ISO string

// PUBLIC_INTERFACE
export function toISODate(d: dayjs.Dayjs): ISODate {
  /** Convert a Day.js instance to YYYY-MM-DD. */
  return d.format('YYYY-MM-DD')
}

// PUBLIC_INTERFACE
export function startOfDay(d: dayjs.Dayjs): dayjs.Dayjs {
  /** Start of day for a given day. */
  return d.startOf('day')
}

// PUBLIC_INTERFACE
export function endOfDay(d: dayjs.Dayjs): dayjs.Dayjs {
  /** End of day for a given day. */
  return d.endOf('day')
}

// PUBLIC_INTERFACE
export function startOfWeek(d: dayjs.Dayjs): dayjs.Dayjs {
  /** Start of ISO week (Monday). */
  return d.startOf('isoWeek')
}

// PUBLIC_INTERFACE
export function endOfWeek(d: dayjs.Dayjs): dayjs.Dayjs {
  /** End of ISO week (Sunday). */
  return d.endOf('isoWeek')
}

// PUBLIC_INTERFACE
export function clampToDayMinutes(mins: number): number {
  /** Clamp minutes to [0..1440]. */
  return Math.max(0, Math.min(24 * 60, Math.round(mins)))
}

// PUBLIC_INTERFACE
export function minutesToLabel(mins: number): string {
  /** Convert minutes (0..1440) to time label like 09:30. */
  const clamped = clampToDayMinutes(mins)
  const h = Math.floor(clamped / 60)
  const m = clamped % 60
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
}

// PUBLIC_INTERFACE
export function labelToMinutes(label: string): number | null {
  /** Convert HH:mm to minutes since midnight; returns null on invalid format. */
  const match = /^(\d{2}):(\d{2})$/.exec(label.trim())
  if (!match) return null
  const h = Number(match[1])
  const m = Number(match[2])
  if (!Number.isFinite(h) || !Number.isFinite(m)) return null
  if (h < 0 || h > 23 || m < 0 || m > 59) return null
  return h * 60 + m
}

// PUBLIC_INTERFACE
export function getMonthGridDays(anchor: dayjs.Dayjs): dayjs.Dayjs[] {
  /** Returns a 6x7 = 42-day grid for the month view (ISO week). */
  const first = anchor.startOf('month')
  const gridStart = startOfWeek(first)
  return Array.from({ length: 42 }, (_, i) => gridStart.add(i, 'day'))
}

// PUBLIC_INTERFACE
export function getWeekDays(anchor: dayjs.Dayjs): dayjs.Dayjs[] {
  /** Returns 7 days for the ISO week containing anchor. */
  const start = startOfWeek(anchor)
  return Array.from({ length: 7 }, (_, i) => start.add(i, 'day'))
}

// PUBLIC_INTERFACE
export function overlaps(aStart: string, aEnd: string, bStart: string, bEnd: string): boolean {
  /**
   * Check if [aStart, aEnd) overlaps [bStart, bEnd).
   * Assumes ISO strings parseable by Day.js.
   */
  const aS = dayjs(aStart)
  const aE = dayjs(aEnd)
  const bS = dayjs(bStart)
  const bE = dayjs(bEnd)
  if (!aS.isValid() || !aE.isValid() || !bS.isValid() || !bE.isValid()) return false
  return aS.isBefore(bE) && bS.isBefore(aE)
}

// PUBLIC_INTERFACE
export function withinDay(isoStart: string, isoEnd: string, day: dayjs.Dayjs): boolean {
  /** Returns true if any part of event overlaps the given day. */
  const dS = startOfDay(day)
  const dE = endOfDay(day).add(1, 'millisecond') // make [start, nextStart) style
  return overlaps(isoStart, isoEnd, dS.toISOString(), dE.toISOString())
}
