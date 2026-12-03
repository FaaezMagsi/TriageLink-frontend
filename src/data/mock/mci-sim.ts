import { SEVERITIES, type Severity } from '@/types/triage'
import { mulberry32, ZONE_SIZES } from './generator'
import type { Snapshot, ZoneName } from './types'

/**
 * SIMULATED mass casualty exercise. No real incident exists. After a person activates MCI mode in the demo,
 * a fixed, seeded set of fictional casualties arrives over simulated minutes. Nothing here activates by itself.
 */
export const AUTHORIZED_STAFF = [
  { name: 'Dr. Sana Malik', role: 'Emergency physician in charge' },
  { name: 'Dr. Omar Rahim', role: 'ED director (demo)' },
  { name: 'Hospital incident commander (demo)', role: 'Hospital administration' },
] as const

export const ACTIVATION_REASONS = [
  'Multiple casualties from a single event are arriving',
  'Notified of a large number of incoming casualties',
  'Suspected hazardous-material exposure',
  'Other (explain in the description)',
] as const

export interface Incident {
  name: string
  location: string
  description: string
  reason: string
  authorizedBy: { name: string; role: string }
  confirmedBy: string
  activatedAt: number
  status: 'active' | 'stood-down'
  stoodDownAt: number | null
  stoodDownNote: string | null
}

export type CasualtyStage = 'awaiting' | 'treatment' | 'observation' | 'done'
export interface Casualty { id: number; priority: Severity; arrivesAt: number; assessedAt: number; treatedUntil: number; observeUntil: number }
const TOTAL = 40
const SPAN = 90
const ASSESS: Record<Severity, [number, number]> = { Critical: [2, 6], High: [5, 15], Moderate: [10, 30], Low: [20, 50] }
const TREAT: Record<Severity, [number, number]> = { Critical: [40, 90], High: [30, 70], Moderate: [20, 50], Low: [10, 25] }

/** The same 40 fictional casualties every time. Times are minutes after activation. */
export const CASUALTIES: Casualty[] = (() => {
  const rnd = mulberry32(7001)
  const mix = (r: number): Severity => (r < 0.2 ? 'Critical' : r < 0.45 ? 'High' : r < 0.75 ? 'Moderate' : 'Low')
  const between = ([a, b]: [number, number]) => a + rnd() * (b - a)
  return Array.from({ length: TOTAL }, (_, i) => {
    const arrivesAt = Math.floor(SPAN * Math.pow(rnd(), 1.5))
    const priority = mix(rnd())
    const assessedAt = arrivesAt + between(ASSESS[priority])
    const treatedUntil = assessedAt + between(TREAT[priority])
    return { id: i + 1, priority, arrivesAt, assessedAt, treatedUntil, observeUntil: treatedUntil + (rnd() < 0.25 ? 20 : 0) }
  }).sort((a, b) => a.arrivesAt - b.arrivesAt).map((c, i) => ({ ...c, id: i + 1 }))
})()

export const stageAt = (c: Casualty, t: number): CasualtyStage | null =>
  t < c.arrivesAt ? null : t < c.assessedAt ? 'awaiting' : t < c.treatedUntil ? 'treatment' : t < c.observeUntil ? 'observation' : 'done'

/** Which room zone a casualty uses while in treatment or observation. */
const zoneOf = (c: Casualty, stage: CasualtyStage): ZoneName | null => (stage === 'observation' ? 'Observation' : stage !== 'treatment' ? null : c.priority === 'Critical' ? 'Resus' : c.priority === 'Low' ? 'Minor' : 'Acute')

const EXTRA = { Ventilators: 8, 'Surgical teams': 3, 'Blood products (units, illustrative)': 40 } as const

export interface MciState {
  elapsed: number
  total: number
  byPriority: Record<Severity, number>
  awaiting: number
  stages: { awaiting: number; treatment: number; observation: number; done: number }
  timeline: { label: string; minute: number; arrivals: number; cumulative: number }[]
  zones: { zone: ZoneName; total: number; baseline: number; mci: number; free: number; overflow: number }[]
  rooms: { total: number; used: number; free: number; overflow: number }
  resources: { name: string; used: number; total: number }[]
}

export function mciState(s: Snapshot, elapsed: number): MciState {
  const arrived = CASUALTIES.filter((c) => c.arrivesAt <= elapsed)
  const byPriority = Object.fromEntries(SEVERITIES.map((p) => [p, arrived.filter((c) => c.priority === p).length])) as Record<Severity, number>
  const stages = { awaiting: 0, treatment: 0, observation: 0, done: 0 }
  const mciZone: Record<ZoneName, number> = { Resus: 0, Acute: 0, Minor: 0, Observation: 0 }
  for (const c of arrived) { const st = stageAt(c, elapsed)!; stages[st]++; const z = zoneOf(c, st); if (z) mciZone[z]++ }
  const zones = s.zones.map((z) => {
    const used = z.occupied + mciZone[z.name]
    return { zone: z.name, total: ZONE_SIZES[z.name], baseline: z.occupied, mci: mciZone[z.name], free: Math.max(0, z.total - used), overflow: Math.max(0, used - z.total) }
  })
  const total = zones.reduce((a, z) => a + z.total, 0)
  const free = zones.reduce((a, z) => a + z.free, 0)
  const overflow = zones.reduce((a, z) => a + z.overflow, 0)
  const crit = CASUALTIES.filter((c) => c.priority === 'Critical' && stageAt(c, elapsed) === 'treatment').length
  const resources = [
    { name: 'Ventilators', used: Math.min(EXTRA.Ventilators, Math.ceil(crit * 0.7)), total: EXTRA.Ventilators },
    { name: 'Surgical teams', used: Math.min(EXTRA['Surgical teams'], Math.ceil(crit / 2)), total: EXTRA['Surgical teams'] },
    { name: 'Blood products (units, illustrative)', used: Math.min(40, byPriority.Critical * 3 + byPriority.High), total: 40 },
  ]
  const timeline: MciState['timeline'] = []
  let cum = 0
  for (let m = 0; m <= Math.max(10, Math.ceil(elapsed / 10) * 10); m += 10) {
    if (m > Math.max(elapsed, 0) + 9) break
    const n = CASUALTIES.filter((c) => c.arrivesAt > m - 10 && c.arrivesAt <= m && c.arrivesAt <= elapsed).length
    cum += n
    timeline.push({ label: `+${m} min`, minute: m, arrivals: n, cumulative: cum })
  }
  return { elapsed, total: arrived.length, byPriority, awaiting: stages.awaiting, stages, timeline, zones, rooms: { total, used: total - free, free, overflow }, resources }
}

export interface LogEntry { id: string; at: number; text: string; source: 'system' | 'staff' }

/** Incident activity log: staff actions plus simulated milestones. */
export function mciLog(incident: Incident, elapsed: number, staffEvents: LogEntry[], s: Snapshot): LogEntry[] {
  const at = (m: number) => incident.activatedAt + m * 60_000
  const out: LogEntry[] = [{ id: 'act', at: incident.activatedAt, text: `MCI activated by ${incident.confirmedBy}, authorised by ${incident.authorizedBy.name}. Reason: ${incident.reason}.`, source: 'staff' }]
  const first = CASUALTIES.find((c) => c.priority === 'Critical' && c.arrivesAt <= elapsed)
  for (let m = 10; m <= elapsed; m += 10) {
    const n = CASUALTIES.filter((c) => c.arrivesAt > m - 10 && c.arrivesAt <= m).length
    if (n > 0) out.push({ id: `w${m}`, at: at(m), text: `${n} ${n === 1 ? 'patient' : 'patients'} arrived in the last 10 minutes (simulated).`, source: 'system' })
    const st = mciState(s, m)
    if (st.rooms.overflow > 0 && !out.some((o) => o.id === 'ov')) out.push({ id: 'ov', at: at(m), text: `All rooms in use. ${st.rooms.overflow} ${st.rooms.overflow === 1 ? 'patient is' : 'patients are'} in overflow areas (simulated).`, source: 'system' })
  }
  if (first) out.push({ id: 'fc', at: at(first.arrivesAt), text: 'First Critical-priority casualty arrived (simulated).', source: 'system' })
  return [...out, ...staffEvents].sort((a, b) => b.at - a.at)
}
