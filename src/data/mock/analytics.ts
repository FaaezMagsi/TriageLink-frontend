import { SEVERITIES, type Severity } from '@/types/triage'
import { hashId } from './anomalies'
import { resolveIssues } from './issues'
import { STATUSES, type Encounter, type PatientStatus, type Snapshot } from './types'
import type { Overrides } from '@/lib/verification'
import { isConfirmed } from '@/lib/validation'

/** Every figure here is computed from the simulated encounters. No real hospital statistics are used. */
const DAY = 86_400_000
export type Grain = 'Daily' | 'Weekly' | 'Monthly'
export const GRAINS: Grain[] = ['Daily', 'Weekly', 'Monthly']
export type ArrivalMode = 'Walk-in' | 'Ambulance' | 'Referral' | 'Police or other'
export const ARRIVAL_MODES: ArrivalMode[] = ['Walk-in', 'Ambulance', 'Referral', 'Police or other']

/** Arrival mode is not in the synthetic dataset, so it is assigned in a repeatable way for the demo. */
/** Minutes waited, only for people who have actually been seen. */
const waits = (list: Encounter[]) => list.filter((e) => e.status !== 'Waiting').map((e) => (e.times.treatmentAt - e.arrivedAt) / 60000)

export function arrivalMode(e: Encounter): ArrivalMode {
  const r = hashId(`mode:${e.id}`) % 100
  const amb = e.priority === 'Critical' ? 60 : e.priority === 'High' ? 40 : 18
  if (r < amb) return 'Ambulance'
  const rest = (r - amb) / (100 - amb)
  return rest < 0.7 ? 'Walk-in' : rest < 0.9 ? 'Referral' : 'Police or other'
}

export const startOfDay = (ms: number) => { const d = new Date(ms); d.setHours(0, 0, 0, 0); return d.getTime() }
export const toInput = (ms: number) => { const d = new Date(ms); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }
export const fromInput = (v: string) => { const [y, m, d] = v.split('-').map(Number); return new Date(y!, m! - 1, d!).getTime() }

export interface TrendPoint { label: string; start: number; total: number; Critical: number; High: number; Moderate: number; Low: number; avgWait: number | null }
export interface Analytics {
  total: number
  avgWait: number | null
  avgTriage: number | null
  critical: number
  escalations: number
  priority: { priority: Severity; count: number; share: number }[]
  modes: { mode: ArrivalMode; count: number }[]
  status: { status: PatientStatus; count: number }[]
  trend: TrendPoint[]
  capacity: { zone: string; occupied: number; total: number; pct: number }[]
  quality: { flagged: number; confirmed: number; rate: number | null }
}

const avg = (xs: number[]) => (xs.length ? Math.round((xs.reduce((a, b) => a + b, 0) / xs.length) * 10) / 10 : null)

export function analytics(s: Snapshot, start: number, end: number, grain: Grain, overrides: Overrides): Analytics {
  const list = s.encounters.filter((e) => e.arrivedAt >= start && e.arrivedAt < end)
  const priority = SEVERITIES.map((p) => { const count = list.filter((e) => e.priority === p).length; return { priority: p, count, share: list.length ? Math.round((count / list.length) * 100) : 0 } })

  const bucket = (t: number) => {
    if (grain === 'Daily') return startOfDay(t)
    if (grain === 'Weekly') return start + Math.floor((t - start) / (7 * DAY)) * 7 * DAY
    const d = new Date(t); return new Date(d.getFullYear(), d.getMonth(), 1).getTime()
  }
  const label = (t: number) => grain === 'Monthly' ? new Date(t).toLocaleDateString('en-GB', { month: 'short', year: 'numeric' }) : (grain === 'Weekly' ? 'Week of ' : '') + new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
  const groups = new Map<number, Encounter[]>()
  for (const e of list) { const k = bucket(e.arrivedAt); (groups.get(k) ?? groups.set(k, []).get(k)!).push(e) }
  const trend = [...groups.entries()].sort((a, b) => a[0] - b[0]).map(([k, es]): TrendPoint => ({
    label: label(k), start: k, total: es.length,
    Critical: es.filter((e) => e.priority === 'Critical').length, High: es.filter((e) => e.priority === 'High').length,
    Moderate: es.filter((e) => e.priority === 'Moderate').length, Low: es.filter((e) => e.priority === 'Low').length,
    avgWait: avg(waits(es)),
  }))

  let flagged = 0, confirmed = 0
  for (const e of list) for (const i of resolveIssues(e, overrides)) { flagged++; if (isConfirmed(i.status)) confirmed++ }

  return {
    total: list.length,
    avgWait: avg(waits(list)),
    avgTriage: avg(list.filter((e) => e.times.triagedAt <= e.asOf).map((e) => (e.times.triagedAt - e.arrivedAt) / 60000)),
    critical: list.filter((e) => e.priority === 'Critical').length,
    escalations: list.filter((e) => e.escalated).length,
    priority,
    modes: ARRIVAL_MODES.map((mode) => ({ mode, count: list.filter((e) => arrivalMode(e) === mode).length })),
    status: STATUSES.map((st) => ({ status: st, count: list.filter((e) => e.status === st).length })),
    trend,
    capacity: s.zones.map((z) => ({ zone: z.name, occupied: z.occupied, total: z.total, pct: Math.round((z.occupied / z.total) * 100) })),
    quality: { flagged, confirmed, rate: flagged ? Math.round((confirmed / flagged) * 100) : null },
  }
}

export function toCsv(a: Analytics, rangeLabel: string): string {
  const q = (v: string | number | null) => (v === null ? '' : `"${String(v).replace(/"/g, '""')}"`)
  const rows: (string | number | null)[][] = [
    ['TriageLink analytics (SIMULATED DEMO DATA, not real patients)'], ['Range', rangeLabel], [],
    ['Metric', 'Value'], ['Total registrations', a.total], ['Average waiting time (min)', a.avgWait], ['Average triage processing time (min)', a.avgTriage],
    ['Critical patients', a.critical], ['Escalations', a.escalations], ['Data-quality verification rate (%)', a.quality.rate], [],
    ['Priority', 'Count', 'Share (%)'], ...a.priority.map((p) => [p.priority, p.count, p.share]), [],
    ['Arrival mode (simulated)', 'Count'], ...a.modes.map((m) => [m.mode, m.count]), [],
    ['Status', 'Count'], ...a.status.map((x) => [x.status, x.count]), [],
    ['Period', 'Registrations', 'Critical', 'High', 'Moderate', 'Low', 'Avg wait (min)'], ...a.trend.map((t) => [t.label, t.total, t.Critical, t.High, t.Moderate, t.Low, t.avgWait]),
  ]
  return rows.map((r) => r.map(q).join(',')).join('\n')
}
