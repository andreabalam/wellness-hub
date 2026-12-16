/**
 * Oura stress: the cache and refresh rules, the in-app nudge, weekly roll-ups,
 * and how they show on Today and Insights.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent, within } from '@testing-library/react'
import type { User } from '@supabase/supabase-js'

vi.mock('../lib/supabase', () => ({ supabase: {} }))
vi.mock('../components/OuraTab', () => ({ default: () => <div>Oura dashboard</div> }))
vi.mock('../lib/oura', async importOriginal => ({
  ...(await importOriginal<typeof import('../lib/oura')>()),
  isOuraConnected: vi.fn().mockResolvedValue(true),
  fetchOuraReadiness: vi.fn().mockResolvedValue(null),
  fetchOuraWorkouts: vi.fn().mockResolvedValue([]),
  fetchOuraStress: vi.fn().mockResolvedValue(null),
  fetchOuraStressRange: vi.fn().mockResolvedValue([]),
}))

import * as oura from '../lib/oura'
import type { OuraStress } from '../lib/oura'
import {
  TODAY_REFRESH_MS,
  dismissStressNudge,
  loadStressDay,
  loadStressHistory,
  meditationVsStress,
  setStressAlert,
  shouldNudge,
  stressAlert,
  stressCache,
  stressWeeks,
  toStressDay,
} from '../lib/stress'
import type { StressDay } from '../lib/stress'
import { weekWins } from '../lib/insights'
import TodayTab from '../components/TodayTab'
import InsightsTab from '../components/InsightsTab'
import { EMPTY_DAY } from '../data/tracker'
import type { DayData } from '../data/tracker'

const mockOura = vi.mocked(oura)
const USER = { id: 'u1' } as User
const ls: Record<string, string> = {}
const NOW = new Date('2026-10-28T15:00:00') // Wednesday; week of Oct 26
const TODAY = '2026-10-28'

const raw = (
  day: string,
  highMin: number,
  summary: OuraStress['day_summary'] = 'normal',
  recMin = 0,
) =>
  ({
    day,
    stress_high: highMin * 60,
    recovery_high: recMin * 60,
    day_summary: summary,
  }) as OuraStress
const sd = (highMin: number, summary: StressDay['summary'] = 'normal'): StressDay => ({
  highMin,
  recoveryMin: 0,
  summary,
  at: NOW.getTime(),
})

beforeEach(() => {
  Object.keys(ls).forEach(k => delete ls[k])
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => ls[k] ?? null,
    setItem: (k: string, v: string) => {
      ls[k] = v
    },
    removeItem: (k: string) => {
      delete ls[k]
    },
    clear: () => Object.keys(ls).forEach(k => delete ls[k]),
  })
  vi.clearAllMocks()
  mockOura.isOuraConnected.mockResolvedValue(true)
  mockOura.fetchOuraReadiness.mockResolvedValue(null)
  mockOura.fetchOuraWorkouts.mockResolvedValue([])
  mockOura.fetchOuraStress.mockResolvedValue(null)
  mockOura.fetchOuraStressRange.mockResolvedValue([])
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(NOW)
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('stress cache', () => {
  it('converts Oura seconds to minutes and drops no_data', () => {
    expect(toStressDay(raw(TODAY, 45, 'no_data', 20), 1)).toEqual({
      highMin: 45,
      recoveryMin: 20,
      summary: null,
      at: 1,
    })
  })

  it("re-fetches today's stress after the refresh window; past days stay cached", async () => {
    mockOura.fetchOuraStress.mockResolvedValue(raw(TODAY, 20))
    expect((await loadStressDay(TODAY))?.highMin).toBe(20)
    mockOura.fetchOuraStress.mockResolvedValue(raw(TODAY, 50))
    expect((await loadStressDay(TODAY))?.highMin).toBe(20) // still fresh
    expect((await loadStressDay(TODAY, NOW.getTime() + TODAY_REFRESH_MS))?.highMin).toBe(50)
    expect(mockOura.fetchOuraStress).toHaveBeenCalledTimes(2)

    mockOura.fetchOuraStress.mockResolvedValue(raw('2026-10-20', 10))
    await loadStressDay('2026-10-20')
    await loadStressDay('2026-10-20', NOW.getTime() + 10 * TODAY_REFRESH_MS)
    expect(mockOura.fetchOuraStress).toHaveBeenCalledTimes(3)
  })

  it('backfills 8 weeks at most twice a day', async () => {
    mockOura.fetchOuraStressRange.mockResolvedValue([raw('2026-10-27', 30), raw(TODAY, 15)])
    const all = await loadStressHistory()
    expect(mockOura.fetchOuraStressRange).toHaveBeenCalledWith('2026-09-03', TODAY)
    expect(all['2026-10-27'].highMin).toBe(30)
    await loadStressHistory(NOW.getTime() + 60_000)
    expect(mockOura.fetchOuraStressRange).toHaveBeenCalledTimes(1)
    expect(Object.keys(stressCache())).toEqual(['2026-10-27', TODAY])
  })
})

describe('stress nudge', () => {
  it('defaults to on at 30 min, and comes back after another threshold once dismissed', () => {
    const a = stressAlert()
    expect(a).toMatchObject({ on: true, thresholdMin: 30 })
    expect(shouldNudge(sd(29), TODAY, a)).toBe(false)
    expect(shouldNudge(sd(30), TODAY, a)).toBe(true)
    const dismissed = dismissStressNudge(TODAY, 35)
    expect(shouldNudge(sd(50), TODAY, dismissed)).toBe(false)
    expect(shouldNudge(sd(65), TODAY, dismissed)).toBe(true)
    expect(shouldNudge(sd(65), TODAY, setStressAlert({ on: false }))).toBe(false)
    expect(shouldNudge(null, TODAY, a)).toBe(false)
  })

  it('keeps only a week of dismissals', () => {
    setStressAlert({ dismissed: { '2026-10-01': 40 } })
    expect(dismissStressNudge(TODAY, 30).dismissed).toEqual({ [TODAY]: 30 })
  })
})

describe('stress roll-ups', () => {
  const stress: Record<string, StressDay> = {
    '2026-10-26': sd(40, 'restored'),
    '2026-10-27': sd(20, 'stressful'),
    '2026-10-20': sd(90),
  }

  it('averages high stress per week and counts restored / stressful days', () => {
    const [w0, w1, w2] = stressWeeks(stress, NOW, 3)
    expect(w0).toEqual({ week: '2026-10-26', highAvg: 30, restoredDays: 1, stressfulDays: 1 })
    expect(w1.highAvg).toBe(90)
    expect(w2.highAvg).toBeNull()
  })

  it('compares meditation days with other days once each side has 5 past days', () => {
    const many: Record<string, StressDay> = {}
    const days: Record<string, DayData> = {}
    for (let i = 1; i <= 10; i++) {
      const date = `2026-10-${String(i).padStart(2, '0')}`
      const med = i % 2 === 0
      many[date] = sd(med ? 20 : 60)
      if (med)
        days[date] = {
          ...EMPTY_DAY,
          medSessions: [{ id: 'm', src: 'manual', min: 10, style: 'x' }],
        }
    }
    many[TODAY] = sd(500) // today isn't finished — ignored
    expect(meditationVsStress(many, days, TODAY)).toEqual({
      withMed: 20,
      without: 60,
      medDays: 5,
      otherDays: 5,
    })
    delete many['2026-10-10']
    expect(meditationVsStress(many, days, TODAY)).toBeNull()
  })

  it('adds restored days to the weekly wins', () => {
    const wins = weekWins({}, NOW, { protTarget: 0, repTops: new Map(), restoredDays: 2 })
    expect(wins).toEqual([
      { kind: 'restored', icon: '😌', text: '2 restored days', sub: 'Oura stress' },
    ])
  })
})

describe('Today — stress chip and nudge', () => {
  const renderToday = (onOpenMeditate = vi.fn()) => {
    render(
      <TodayTab
        user={USER}
        date={new Date()}
        onDateChange={() => {}}
        onOpenFood={() => {}}
        onOpenTrain={() => {}}
        onOpenMeditate={onOpenMeditate}
      />,
    )
    return onOpenMeditate
  }

  it("shows today's stress and nudges past the limit; Meditate opens the tab", async () => {
    mockOura.fetchOuraStress.mockResolvedValue(raw(TODAY, 45, 'normal', 20))
    const onOpenMeditate = renderToday()
    expect(await screen.findByText(/high stress today/)).toHaveTextContent(
      "You've had 45 min of high stress today. Take 5 minutes?",
    )
    expect(screen.getByRole('button', { name: 'Stress details' })).toHaveTextContent(
      '45 min high stress · 20 min recovery · Normal day',
    )
    fireEvent.click(screen.getByRole('button', { name: '🧘 Meditate' }))
    expect(onOpenMeditate).toHaveBeenCalled()
  })

  it('"Not now" hides the nudge for today', async () => {
    mockOura.fetchOuraStress.mockResolvedValue(raw(TODAY, 45))
    renderToday()
    fireEvent.click(await screen.findByRole('button', { name: 'Not now' }))
    expect(screen.queryByText(/high stress today/)).toBeNull()
    expect(stressAlert().dismissed[TODAY]).toBe(45)
  })

  it('no nudge under the limit; the sheet changes the limit and shows the week', async () => {
    ls.whub_oura_stress_v1 = JSON.stringify({ '2026-10-27': sd(70, 'stressful') })
    mockOura.fetchOuraStress.mockResolvedValue(raw(TODAY, 20))
    renderToday()
    const chip = await screen.findByRole('button', { name: 'Stress details' })
    expect(await within(chip).findByText('20 min')).toBeInTheDocument()
    expect(screen.queryByText(/high stress today/)).toBeNull()

    fireEvent.click(chip)
    const sheet = screen.getByRole('dialog', { name: 'Stress' })
    expect(within(sheet).getByText('1 h 10 m')).toBeInTheDocument()
    fireEvent.change(within(sheet).getByLabelText('Minutes of high stress'), {
      target: { value: '15' },
    })
    expect(stressAlert().thresholdMin).toBe(15)
    fireEvent.click(within(sheet).getByRole('button', { name: 'Close stress' }))
    expect(screen.getByText(/high stress today/)).toBeInTheDocument()
  })

  it('hides stress when Oura is not connected', async () => {
    mockOura.isOuraConnected.mockResolvedValue(false)
    renderToday()
    await Promise.resolve()
    expect(screen.queryByRole('button', { name: 'Stress details' })).toBeNull()
    expect(mockOura.fetchOuraStress).not.toHaveBeenCalled()
  })
})

describe('Insights — stress', () => {
  it('shows the high-stress trend and restored days from the 8-week backfill', async () => {
    mockOura.fetchOuraStressRange.mockResolvedValue([
      raw('2026-10-26', 40, 'restored'),
      raw('2026-10-27', 20),
      raw('2026-10-20', 90),
    ])
    render(<InsightsTab user={USER} />)
    const label = await screen.findByText(/^High stress \/ day/)
    expect(label.closest('.trend-row')).toHaveTextContent('30 min▼ −60 min')
    expect(label.closest('.trend-row')!.querySelector('.trend-row__delta')).toHaveClass(
      'trend-row__delta--good',
    )
    expect(screen.getByText('1 restored day')).toBeInTheDocument()
  })

  it('has no stress row without data', () => {
    mockOura.isOuraConnected.mockResolvedValue(false)
    render(<InsightsTab user={USER} />)
    expect(screen.queryByText(/^High stress/)).toBeNull()
  })
})
