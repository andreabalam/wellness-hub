import { useState } from 'react'
import {
  STRESS_THRESHOLDS,
  fmtStressMin,
  setStressAlert,
  stressAlert,
  stressCache,
  stressColor,
} from '../../lib/stress'
import type { StressAlert, StressDay } from '../../lib/stress'
import { addDaysToKey } from '../../lib/dateKey'

const LABEL: Record<string, string> = {
  restored: 'Restored day',
  normal: 'Normal day',
  stressful: 'Stressful day',
}

/** Today's stress in one line, under the week strip; opens the Stress sheet. */
export function StressChip({ day, onOpen }: { day: StressDay | null; onOpen: () => void }) {
  return (
    <button type="button" className="stress-chip" onClick={onOpen} aria-label="Stress details">
      <span aria-hidden="true">😮‍💨</span>
      {day ? (
        <>
          <strong>{fmtStressMin(day.highMin)}</strong> high stress
          {day.recoveryMin > 0 && <> · {fmtStressMin(day.recoveryMin)} recovery</>}
          {day.summary && (
            <span style={{ color: stressColor(day.summary) }}> · {LABEL[day.summary]}</span>
          )}
        </>
      ) : (
        <span className="text-muted">No stress data yet today</span>
      )}
      <span className="stress-chip__go" aria-hidden="true">
        ›
      </span>
    </button>
  )
}

/** The "take a breath" banner once the day's high stress passes the limit. */
export function StressNudge({
  day,
  onMeditate,
  onDismiss,
}: {
  day: StressDay
  onMeditate: () => void
  onDismiss: () => void
}) {
  return (
    <div className="stress-nudge" role="status">
      <div className="stress-nudge__text">
        You've had <strong>{fmtStressMin(day.highMin)}</strong> of high stress today. Take 5
        minutes?
      </div>
      <div className="flex gap-8">
        <button type="button" className="tbtn tbtn--teal" onClick={onMeditate}>
          🧘 Meditate
        </button>
        <button type="button" className="tbtn tbtn-ghost" onClick={onDismiss}>
          Not now
        </button>
      </div>
    </div>
  )
}

/** Sheet body: today's numbers, the last 7 days and the alert setting. */
export function StressDetails({
  date,
  day,
  onMeditate,
  onAlertChange,
}: {
  date: string
  day: StressDay | null
  onMeditate: () => void
  onAlertChange: (a: StressAlert) => void
}) {
  const [alert, setAlert] = useState(stressAlert)
  const cache = stressCache()
  const week = Array.from({ length: 7 }, (_, i) => addDaysToKey(date, -i))
  const max = Math.max(60, ...week.map(d => cache[d]?.highMin ?? 0))
  const update = (patch: Partial<StressAlert>) => {
    const next = setStressAlert(patch)
    setAlert(next)
    onAlertChange(next)
  }

  return (
    <div className="stress-details">
      <div className="stress-details__today">
        <div>
          <div className="stress-details__num text-coral">{fmtStressMin(day?.highMin ?? 0)}</div>
          <div className="text-muted text-sm">high stress</div>
        </div>
        <div>
          <div className="stress-details__num text-teal">{fmtStressMin(day?.recoveryMin ?? 0)}</div>
          <div className="text-muted text-sm">recovery</div>
        </div>
        {day?.summary && (
          <div>
            <div className="stress-details__num" style={{ color: stressColor(day.summary) }}>
              {day.summary}
            </div>
            <div className="text-muted text-sm">so far</div>
          </div>
        )}
      </div>
      <div className="train-plan-hint">
        From Oura: a running total for the day that updates as your ring syncs, not a live reading.
      </div>

      <button type="button" className="btn btn--teal w-full mb-16" onClick={onMeditate}>
        🧘 Meditate now
      </button>

      <div className="tlabel text-muted2">Last 7 days · high stress</div>
      <ul className="stress-week">
        {week.map(d => {
          const s = cache[d]
          return (
            <li key={d} className="stress-week__row">
              <span className="stress-week__day">
                {new Date(d + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'short' })}
              </span>
              <span className="stress-week__bar">
                {s && (
                  <span
                    style={{
                      width: `${Math.min(100, (s.highMin / max) * 100)}%`,
                      background: stressColor(s.summary),
                    }}
                  />
                )}
              </span>
              <span className="stress-week__val">{s ? fmtStressMin(s.highMin) : '—'}</span>
            </li>
          )
        })}
      </ul>

      <div className="tlabel text-muted2 mt-16">Reminder</div>
      <label className="stress-alert">
        <input
          type="checkbox"
          checked={alert.on}
          onChange={e => update({ on: e.target.checked })}
        />
        Remind me to take a break after
        <select
          className="tinput stress-alert__min"
          value={alert.thresholdMin}
          disabled={!alert.on}
          aria-label="Minutes of high stress"
          onChange={e => update({ thresholdMin: Number(e.target.value) })}
        >
          {STRESS_THRESHOLDS.map(m => (
            <option key={m} value={m}>
              {fmtStressMin(m)}
            </option>
          ))}
        </select>
        of high stress in a day
      </label>
      <div className="train-plan-hint">
        Shows on Today when you open the app. Saved on this device.
      </div>
    </div>
  )
}
