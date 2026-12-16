/**
 * src/lib/stress.ts
 *
 * Oura daily stress: a local cache (today refreshes as the ring syncs during
 * the day), the in-app "high stress" nudge, and weekly roll-ups for Insights.
 * Oura only exposes a running daily total — minutes of high stress / high
 * recovery so far and a day label — not a live reading.
 */
import type { DayData } from '../data/tracker'
import { dayMedSessions, medTotals } from '../data/tracker'
import { addDaysToKey, todayKey } from './dateKey'
import { fetchOuraStress, fetchOuraStressRange } from './oura'
import type { OuraStress } from './oura'
import { safeGet, safeSet } from './storage'
import { STRESS_ALERT_KEY, STRESS_CACHE_KEY, STRESS_HISTORY_SYNC_KEY } from './storageKeys'
import { weekStart } from './workoutWeeks'

export type StressSummary = 'restored' | 'normal' | 'stressful' | null

export interface StressDay {
  /** Minutes of high stress so far */
  highMin: number
  /** Minutes of high recovery so far */
  recoveryMin: number
  summary: StressSummary
  /** When this was fetched (ms) */
  at: number
}

/** Today's figure is re-fetched at most this often */
export const TODAY_REFRESH_MS = 10 * 60 * 1000
const HISTORY_DAYS = 56
const HISTORY_REFRESH_MS = 12 * 60 * 60 * 1000

export function toStressDay(s: OuraStress, at = Date.now()): StressDay {
  return {
    highMin: Math.round((s.stress_high ?? 0) / 60),
    recoveryMin: Math.round((s.recovery_high ?? 0) / 60),
    summary: s.day_summary && s.day_summary !== 'no_data' ? s.day_summary : null,
    at,
  }
}

export function stressCache(): Record<string, StressDay> {
  return safeGet<Record<string, StressDay>>(STRESS_CACHE_KEY, {})
}

function saveDays(patch: Record<string, StressDay>): Record<string, StressDay> {
  const all = { ...stressCache(), ...patch }
  safeSet(STRESS_CACHE_KEY, all)
  return all
}

/**
 * The day's stress: cached, re-fetched when it's today and older than
 * TODAY_REFRESH_MS (or missing). Past days are final once cached.
 */
export async function loadStressDay(date: string, now = Date.now()): Promise<StressDay | null> {
  const cached = stressCache()[date]
  const fresh = cached && (date !== todayKey() || now - cached.at < TODAY_REFRESH_MS)
  if (fresh) return cached
  const s = await fetchOuraStress(date)
  if (!s) return cached ?? null
  const day = toStressDay(s, now)
  saveDays({ [date]: day })
  return day
}

/** Backfill the last 8 weeks, at most twice a day. Returns the cache. */
export async function loadStressHistory(now = Date.now()): Promise<Record<string, StressDay>> {
  const last = safeGet<number>(STRESS_HISTORY_SYNC_KEY, 0)
  if (now - last < HISTORY_REFRESH_MS) return stressCache()
  const end = todayKey()
  const items = await fetchOuraStressRange(addDaysToKey(end, -(HISTORY_DAYS - 1)), end)
  const patch: Record<string, StressDay> = {}
  for (const s of items) if (s.day) patch[s.day] = toStressDay(s, now)
  safeSet(STRESS_HISTORY_SYNC_KEY, now)
  return saveDays(patch)
}

/** Colour for Oura's day label (shared with the Oura dashboard's stress card). */
export function stressColor(summary: string | null): string {
  if (!summary || summary === 'no_data') return 'var(--muted)'
  if (summary === 'restored') return 'var(--green-light)'
  if (summary === 'normal') return 'var(--teal-light)'
  return 'var(--coral-light)'
}

export const fmtStressMin = (min: number) =>
  min >= 60 ? `${Math.floor(min / 60)} h${min % 60 ? ` ${min % 60} m` : ''}` : `${min} min`

// ── Nudge ────────────────────────────────────────────────────────

export interface StressAlert {
  on: boolean
  /** Minutes of high stress in a day that trigger the nudge */
  thresholdMin: number
  /** date → high-stress minutes when the nudge was last dismissed */
  dismissed: Record<string, number>
}

export const STRESS_THRESHOLDS = [15, 30, 45, 60, 90, 120]
const ALERT_DEFAULTS: StressAlert = { on: true, thresholdMin: 30, dismissed: {} }

export function stressAlert(): StressAlert {
  return { ...ALERT_DEFAULTS, ...safeGet<Partial<StressAlert>>(STRESS_ALERT_KEY, {}) }
}

export function setStressAlert(patch: Partial<StressAlert>): StressAlert {
  const next = { ...stressAlert(), ...patch }
  safeSet(STRESS_ALERT_KEY, next)
  return next
}

/** Dismiss today's nudge; it returns once another `thresholdMin` of stress adds up. */
export function dismissStressNudge(date: string, highMin: number): StressAlert {
  const { dismissed } = stressAlert()
  // Keep only the last week of dismissals
  const keep = Object.fromEntries(
    Object.entries(dismissed).filter(([d]) => d >= addDaysToKey(date, -7)),
  )
  return setStressAlert({ dismissed: { ...keep, [date]: highMin } })
}

/** Show the nudge once the day's high stress crosses the limit (again, after a dismissal). */
export function shouldNudge(
  day: StressDay | null | undefined,
  date: string,
  alert: StressAlert,
): boolean {
  if (!alert.on || !day) return false
  const since = alert.dismissed[date]
  const bar = since == null ? alert.thresholdMin : since + alert.thresholdMin
  return day.highMin >= bar
}

// ── Insights roll-ups ────────────────────────────────────────────

export interface StressWeek {
  week: string // Monday YYYY-MM-DD
  /** Average high-stress minutes over days with data; null when none */
  highAvg: number | null
  restoredDays: number
  stressfulDays: number
}

/** The last `n` Mon–Sun weeks ending with the current one, newest first. */
export function stressWeeks(stress: Record<string, StressDay>, today: Date, n = 8): StressWeek[] {
  const current = weekStart(today)
  const weeks = Array.from({ length: n }, (_, i) => addDaysToKey(current, -7 * i))
  return weeks.map(week => {
    const ds = Object.entries(stress)
      .filter(([date]) => weekStart(date) === week)
      .map(([, d]) => d)
    const withData = ds.filter(d => d.summary != null || d.highMin > 0 || d.recoveryMin > 0)
    return {
      week,
      highAvg: withData.length
        ? Math.round(withData.reduce((s, d) => s + d.highMin, 0) / withData.length)
        : null,
      restoredDays: ds.filter(d => d.summary === 'restored').length,
      stressfulDays: ds.filter(d => d.summary === 'stressful').length,
    }
  })
}

/** Fewest days on each side before the meditation comparison is shown */
export const MIN_COMPARE_DAYS = 5

/**
 * Average high stress on days you meditated vs days you didn't (past days
 * only — today isn't finished). Null until each side has MIN_COMPARE_DAYS.
 */
export function meditationVsStress(
  stress: Record<string, StressDay>,
  days: Record<string, DayData>,
  today = todayKey(),
): { withMed: number; without: number; medDays: number; otherDays: number } | null {
  const withMed: number[] = []
  const without: number[] = []
  for (const [date, s] of Object.entries(stress)) {
    if (date >= today || s.summary == null) continue
    const day = days[date]
    const med = day ? medTotals(dayMedSessions(day)).min : 0
    ;(med > 0 ? withMed : without).push(s.highMin)
  }
  if (withMed.length < MIN_COMPARE_DAYS || without.length < MIN_COMPARE_DAYS) return null
  const avg = (xs: number[]) => Math.round(xs.reduce((a, b) => a + b, 0) / xs.length)
  return {
    withMed: avg(withMed),
    without: avg(without),
    medDays: withMed.length,
    otherDays: without.length,
  }
}
