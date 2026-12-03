import type { Severity } from '@/types/triage'
import { SEVERITIES } from '@/types/triage'
import { formatClock, formatDay } from '@/lib/time'
import { TOTAL_ROOMS } from './generator'
import type { AlertItem, AlertType, Encounter, PatientStatus, RangeKey, Snapshot } from './types'

const HOUR = 3_600_000
const DAY = 24 * HOUR

export type PriorityFilter = Severity | 'all'

function startOfDay(ms: number) {
  const d = new Date(ms)
  d.setHours(0, 0, 0, 0)
  return d.getTime()
}

export function rangeWindow(now: number, range: RangeKey): { start: number; prevStart: number; prevEnd: number } {
  if (range === 'today') {
    const start = startOfDay(now)
    return { start, prevStart: start - DAY, prevEnd: now - DAY }
  }
  const len = range === '24h' ? DAY : range === '7d' ? 7 * DAY : 30 * DAY
  return { start: now - len, prevStart: now - 2 * len, prevEnd: now - len }
}

export function inRange(s: Snapshot, range: RangeKey): Encounter[] {
  const { start } = rangeWindow(s.now, range)
  return s.encounters.filter((e) => e.arrivedAt >= start)
}

/** What priority a patient has right now, or none. Screens supply it, because confirmations change during a session. */
export type PriorityOf = (e: Encounter) => Severity | null

export function byPriority(list: Encounter[], p: PriorityFilter, priorityOf: PriorityOf): Encounter[] {
  return p === 'all' ? list : list.filter((e) => priorityOf(e) === p)
}

export const isActive = (e: Encounter) => e.status !== 'Discharged'

export interface Trend { direction: 'up' | 'down' | 'flat'; label: string }
export interface Kpi {
  key: 'total' | 'waiting' | 'critical' | 'treatment' | 'beds' | 'discharged'
  label: string
  value: number
  support: string
  trend: Trend | null
  of?: number
}

function pctTrend(cur: number, prev: number, vs: string): Trend | null {
  if (prev === 0) return null
  const pct = Math.round(((cur - prev) / prev) * 100)
  return { direction: pct > 0 ? 'up' : pct < 0 ? 'down' : 'flat', label: `${pct > 0 ? '+' : ''}${pct}% ${vs}` }
}
function absTrend(cur: number, prev: number): Trend {
  const d = cur - prev
  return { direction: d > 0 ? 'up' : d < 0 ? 'down' : 'flat', label: d === 0 ? 'No change vs 1 h ago' : `${d > 0 ? '+' : ''}${d} vs 1 h ago` }
}

export function kpis(s: Snapshot, range: RangeKey, priorityOf: PriorityOf): Kpi[] {
  const w = rangeWindow(s.now, range)
  const cur = s.encounters.filter((e) => e.arrivedAt >= w.start)
  const prev = s.encounters.filter((e) => e.arrivedAt >= w.prevStart && e.arrivedAt < w.prevEnd)
  const isDis = (e: Encounter) => e.status === 'Discharged'
  // No comparison when the earlier window reaches back past the simulated history.
  const oldest = s.encounters.length ? s.encounters[s.encounters.length - 1]!.arrivedAt : s.now
  const hasPrev = w.prevStart >= oldest - 3_600_000
  const vs = range === 'today' ? 'vs same time yesterday' : 'vs previous period'
  const live = s.encounters.filter(isActive)
  const waiting = live.filter((e) => e.status === 'Waiting').length
  const isCritical = (e: Encounter) => isActive(e) && priorityOf(e) === 'Critical'
  const critical = live.filter(isCritical).length
  const treatment = live.filter((e) => e.status === 'In treatment').length
  const occupied = s.zones.reduce((a, z) => a + z.occupied, 0)
  const rangeName = range === 'today' ? 'arrived today' : range === '24h' ? 'arrived in 24 h' : range === '7d' ? 'arrived in 7 days' : 'arrived in 30 days'
  return [
    { key: 'total', label: 'Total patients', value: cur.length, support: rangeName, trend: hasPrev ? pctTrend(cur.length, prev.length, vs) : null },
    { key: 'waiting', label: 'Waiting for assessment', value: waiting, support: 'in the waiting area now', trend: absTrend(waiting, s.earlier.waiting) },
    { key: 'critical', label: 'Critical patients', value: critical, support: 'active, Critical priority', trend: absTrend(critical, s.earlierEncounters.filter(isCritical).length) },
    { key: 'treatment', label: 'Patients in treatment', value: treatment, support: 'being treated now', trend: absTrend(treatment, s.earlier.treatment) },
    { key: 'beds', label: 'Available beds / rooms', value: TOTAL_ROOMS - occupied, support: `of ${TOTAL_ROOMS} rooms free`, trend: absTrend(TOTAL_ROOMS - occupied, TOTAL_ROOMS - s.earlier.occupied), of: TOTAL_ROOMS },
    { key: 'discharged', label: 'Patients discharged', value: cur.filter(isDis).length, support: range === 'today' ? 'discharged today' : 'discharged in period', trend: hasPrev ? pctTrend(cur.filter(isDis).length, prev.filter(isDis).length, vs) : null },
  ]
}

/** The mix among arrivals that have a priority. `none` counts the rest, so nobody disappears without a word. */
export function distribution(s: Snapshot, range: RangeKey, priorityOf: PriorityOf): { slices: { priority: Severity; count: number; share: number }[]; none: number } {
  const levels = inRange(s, range).map(priorityOf)
  const rated = levels.filter(Boolean).length
  const slices = SEVERITIES.map((priority) => {
    const count = levels.filter((p) => p === priority).length
    return { priority, count, share: rated ? count / rated : 0 }
  })
  return { slices, none: levels.length - rated }
}

export interface ArrivalPoint { label: string; total: number }

export function arrivalsSeries(s: Snapshot, range: RangeKey, priority: PriorityFilter, priorityOf: PriorityOf): ArrivalPoint[] {
  const daily = range === '7d' || range === '30d'
  const step = daily ? DAY : HOUR
  const { start } = rangeWindow(s.now, range)
  const first = daily ? startOfDay(start) : Math.floor(start / HOUR) * HOUR
  const lastStart = daily ? startOfDay(s.now) : Math.floor(s.now / HOUR) * HOUR
  const points: ArrivalPoint[] = []
  const idx = new Map<number, ArrivalPoint>()
  for (let t = first; t <= lastStart; t += step) {
    const p: ArrivalPoint = { label: daily ? formatDay(t) : formatClock(t), total: 0 }
    points.push(p)
    idx.set(t, p)
  }
  for (const e of s.encounters) {
    if (e.arrivedAt < start) break // the same window as inRange, so every total on screen agrees
    if (priority !== 'all' && priorityOf(e) !== priority) continue
    const key = daily ? startOfDay(e.arrivedAt) : Math.floor(e.arrivedAt / HOUR) * HOUR
    const p = idx.get(key)
    if (p) p.total++
  }
  return points
}

export function capacity(s: Snapshot) {
  return s.zones.map((z) => ({ zone: z.name, occupied: z.occupied, free: z.total - z.occupied, total: z.total }))
}

const PRIORITY_RANK: Record<Severity, number> = { Critical: 0, High: 1, Moderate: 2, Low: 3 }

/** One entry per room, grouped by zone. Occupied rooms hold the patient, most urgent first. */
export function roomMap(s: Snapshot, priorityOf: PriorityOf) {
  const rank = (e: Encounter) => { const p = priorityOf(e); return p ? PRIORITY_RANK[p] : 4 }
  return s.zones.map((z) => {
    const occ = s.encounters.filter((e) => e.zone === z.name).sort((a, b) => rank(a) - rank(b) || a.arrivedAt - b.arrivedAt)
    return { zone: z.name, total: z.total, occupied: occ.length, slots: Array.from({ length: z.total }, (_, i) => occ[i] ?? null) }
  })
}

const ALERT_ORDER: AlertType[] = ['escalation', 'critical', 'review', 'vitals']

export interface AlertSummary { counts: Record<AlertType, number>; items: AlertItem[]; byType: Record<AlertType, AlertItem[]> }

const ALERT_TITLES: Record<AlertType, string> = {
  escalation: 'Escalation',
  critical: 'Critical patient',
  review: 'Awaiting urgent review',
  vitals: 'Unusual vital signs',
}

function matches(e: Encounter, t: AlertType, priorityOf: PriorityOf): boolean {
  return t === 'escalation' ? e.escalated : t === 'critical' ? priorityOf(e) === 'Critical' : t === 'review' ? e.urgentReview : !!e.flag
}

/** Only active patients raise these, and every active patient has a priority (held if nothing else). */
function toAlert(e: Encounter, type: AlertType, priorityOf: PriorityOf): AlertItem {
  const where = e.status === 'Waiting' ? `Waiting ${e.waitedMin} min` : e.status
  const detail = type === 'escalation' ? `${e.escalationNote} \u00b7 ${e.complaint}` : type === 'vitals' ? `${e.flag} \u00b7 ${e.complaint}` : `${e.complaint} \u00b7 ${where}`
  return { key: `${type}-${e.id}`, type, patientId: e.id, name: e.name, title: ALERT_TITLES[type], detail, priority: priorityOf(e)!, at: e.arrivedAt, encounter: e }
}

/** `byType` lists every patient matching a type; `items` shows each patient once, under the most urgent type. */
export function alerts(s: Snapshot, priorityOf: PriorityOf, priority: PriorityFilter = 'all'): AlertSummary {
  const live = byPriority(s.encounters.filter(isActive), priority, priorityOf)
  const byType = { escalation: [], critical: [], review: [], vitals: [] } as Record<AlertType, AlertItem[]>
  const items: AlertItem[] = []
  for (const e of live) {
    const types = ALERT_ORDER.filter((t) => matches(e, t, priorityOf))
    for (const t of types) byType[t].push(toAlert(e, t, priorityOf))
    if (types[0]) items.push(toAlert(e, types[0], priorityOf))
  }
  const order = (a: AlertItem, b: AlertItem) => a.at - b.at
  items.sort((a, b) => ALERT_ORDER.indexOf(a.type) - ALERT_ORDER.indexOf(b.type) || order(a, b))
  for (const t of ALERT_ORDER) byType[t].sort(order)
  const counts = { escalation: byType.escalation.length, critical: byType.critical.length, review: byType.review.length, vitals: byType.vitals.length }
  return { counts, items, byType }
}

export interface AppNotification { id: string; title: string; detail: string; at: number; patientId: string; encounter: Encounter }

export function notifications(s: Snapshot, priorityOf: PriorityOf): AppNotification[] {
  return alerts(s, priorityOf).items
    .filter((a) => a.type === 'escalation' || a.type === 'review' || a.type === 'critical')
    .slice(0, 6)
    .map((a) => ({ id: a.key, title: a.title, detail: `${a.name} · ${a.detail}`, at: a.at, patientId: a.patientId, encounter: a.encounter }))
}

export function criticalCount(s: Snapshot, priorityOf: PriorityOf): number {
  return s.encounters.filter((e) => isActive(e) && priorityOf(e) === 'Critical').length
}

export function searchEncounters(s: Snapshot, term: string, priorityOf: PriorityOf, limit = 6): Encounter[] {
  const t = term.trim().toLowerCase()
  if (!t) return []
  // Priority is only worked out when the words could be a priority.
  const levels: Severity[] = SEVERITIES.filter((p) => p.toLowerCase().includes(t))
  const out: Encounter[] = []
  for (const e of s.encounters) {
    if (`${e.id} ${e.name} ${e.complaint}`.toLowerCase().includes(t) || (levels.length > 0 && levels.some((p) => p === priorityOf(e)))) {
      out.push(e)
      if (out.length >= limit) break
    }
  }
  return out
}

export function findEncounter(s: Snapshot, id: string): Encounter | undefined {
  return s.encounters.find((e) => e.id === id)
}

/** Patient directory: filtering, sorting and paging all happen here so the screen stays simple. */
export type SortKey = 'arrival' | 'name' | 'age' | 'priority'
export interface ListQuery { q: string; priorities: Severity[]; status: PatientStatus | 'all'; sort: SortKey; dir: 'asc' | 'desc'; page: number; size: number }
const PRI_RANK: Record<Severity, number> = { Critical: 0, High: 1, Moderate: 2, Low: 3 }

export function queryPatients(s: Snapshot, q: ListQuery, priorityOf: PriorityOf): { rows: Encounter[]; total: number; pages: number; page: number } {
  const t = q.q.trim().toLowerCase()
  const rank = (e: Encounter) => { const p = priorityOf(e); return p ? PRI_RANK[p] : 4 }
  let list = s.encounters.filter((e) =>
    (q.status === 'all' || e.status === q.status) &&
    (!t || `${e.id} ${e.name} ${e.complaint} ${e.doctor ?? ''}`.toLowerCase().includes(t)) &&
    (q.priorities.length === 0 || q.priorities.some((p) => p === priorityOf(e))))
  const sign = q.dir === 'asc' ? 1 : -1
  list = [...list].sort((a, b) => {
    // Urgency is about who is still here: active patients first, then priority, then the longest wait.
    if (q.sort === 'priority') {
      const here = Number(isActive(b)) - Number(isActive(a))
      return here || (rank(a) - rank(b)) * sign || (isActive(a) ? a.arrivedAt - b.arrivedAt : b.arrivedAt - a.arrivedAt)
    }
    const c = q.sort === 'name' ? a.name.localeCompare(b.name)
      : q.sort === 'age' ? a.age - b.age
      : a.arrivedAt - b.arrivedAt
    return c * sign || b.arrivedAt - a.arrivedAt
  })
  const pages = Math.max(1, Math.ceil(list.length / q.size))
  const page = Math.min(Math.max(1, q.page), pages)
  return { rows: list.slice((page - 1) * q.size, page * q.size), total: list.length, pages, page }
}
