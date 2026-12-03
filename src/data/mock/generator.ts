import sample from '../sample-queue.json'
import type { QueuePatient, Severity } from '@/types/triage'
import { SEVERITIES } from '@/types/triage'
import { DOCTORS, FIRST_NAMES, LAST_NAMES } from './names'
import { anomalyFor } from './anomalies'
import type { DischargeMode, Encounter, LiveCounts, PatientStatus, Snapshot, Zone, ZoneName } from './types'

/**
 * Everything on the dashboard comes from here. It is a seeded simulation:
 * same seed, same patients. Complaints, vitals and the priority mix are taken from the
 * synthetic dataset; names, times, doctors and rooms are invented for the demo.
 */
export const TEMPLATES = sample.queue as unknown as QueuePatient[]
const HOUR_WEIGHTS = sample.agg.hours as number[]
const LABEL_COUNTS = sample.agg.labels as number[] // Low, Moderate, High, Critical

const MIN = 60_000
const HOUR = 60 * MIN
export const TICK_MS = 6 * MIN
const DAILY_MEAN = 110
const HISTORY_DAYS = 30
const FUTURE_HOURS = 48

export const ZONE_SIZES: Record<ZoneName, number> = { Resus: 4, Acute: 10, Minor: 6, Observation: 6 }
export const TOTAL_ROOMS = Object.values(ZONE_SIZES).reduce((a, b) => a + b, 0)

export function mulberry32(seed: number) {
  let a = seed
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

interface Plan {
  id: string
  name: string
  age: number
  gender: string
  arrivedAt: number
  complaint: string
  priority: Severity
  flag: string | null
  doctor: string
  wait: number
  assess: number
  treat: number
  obs: number
  esc: number
  tpl: number
  outcome: DischargeMode
}

const WAIT: Record<Severity, number> = { Critical: 3, High: 14, Moderate: 32, Low: 55 }
const TREAT: Record<Severity, number> = { Critical: 360, High: 260, Moderate: 170, Low: 75 }

function vitalsFlag(v: QueuePatient): string | null {
  if (v.SpO2_percent != null && v.SpO2_percent < 90) return `SpO₂ ${v.SpO2_percent}%`
  if (v.Systolic_BP_mmHg != null && v.Systolic_BP_mmHg < 90) return `Systolic BP ${v.Systolic_BP_mmHg} mmHg`
  if (v.Heart_Rate_bpm != null && v.Heart_Rate_bpm > 130) return `Heart rate ${v.Heart_Rate_bpm} bpm`
  if (v.Respiratory_Rate_per_min != null && v.Respiratory_Rate_per_min > 28) return `Respiratory rate ${v.Respiratory_Rate_per_min}/min`
  if (v.Temperature_C != null && v.Temperature_C >= 39.5) return `Temperature ${v.Temperature_C} °C`
  if (v.GCS_3_15 != null && v.GCS_3_15 < 13) return `GCS ${v.GCS_3_15}`
  return null
}

const BY_LABEL: Record<Severity, QueuePatient[]> = {
  Low: TEMPLATES.filter((t) => t.label === 'Low'),
  Moderate: TEMPLATES.filter((t) => t.label === 'Moderate'),
  High: TEMPLATES.filter((t) => t.label === 'High'),
  Critical: TEMPLATES.filter((t) => t.label === 'Critical'),
}

function pickPriority(r: number): Severity {
  const total = LABEL_COUNTS.reduce((a, b) => a + b, 0)
  let acc = 0
  for (let i = 0; i < SEVERITIES.length; i++) {
    acc += LABEL_COUNTS[i] / total
    if (r < acc) return SEVERITIES[i]
  }
  return 'Low'
}

function outcomeFor(priority: Severity, r: number): DischargeMode {
  const adm = { Critical: 0.55, High: 0.35, Moderate: 0.1, Low: 0.02 }[priority]
  const tr = { Critical: 0.7, High: 0.4, Moderate: 0.12, Low: 0.02 }[priority]
  return r < adm ? 'Admitted' : r < tr ? 'Transferred' : 'Home'
}

function pick<T>(list: T[], r: number): T {
  return list[Math.min(list.length - 1, Math.floor(r * list.length))]
}

export function generatePlans(baseNow: number, seed = 20261110): Plan[] {
  const rnd = mulberry32(seed)
  const peak = Math.max(...HOUR_WEIGHTS)
  const w = HOUR_WEIGHTS.map((h) => 0.35 + 0.65 * (h / peak))
  const wsum = w.reduce((a, b) => a + b, 0)
  const hourStart = Math.floor(baseNow / HOUR) * HOUR
  const arrivals: number[] = []
  for (let t = hourStart - HISTORY_DAYS * 24 * HOUR; t <= hourStart + FUTURE_HOURS * HOUR; t += HOUR) {
    const mean = (DAILY_MEAN * w[new Date(t).getHours()]) / wsum
    const n = Math.max(0, Math.round(mean * (0.75 + 0.5 * rnd())))
    for (let i = 0; i < n; i++) arrivals.push(t + Math.floor(rnd() * 60) * MIN)
  }
  arrivals.sort((a, b) => a - b)

  return arrivals.map((arrivedAt, i): Plan => {
    const priority = pickPriority(rnd())
    const tpl = pick(BY_LABEL[priority], rnd())
    const age = Math.max(1, Math.min(95, Math.round((tpl.Age_Years ?? 40) + (rnd() * 4 - 2))))
    const obs = priority !== 'Low' && rnd() < 0.6 ? 90 * (0.6 + 0.8 * rnd()) : 0
    const plan: Plan = {
      id: `DEMO-${String(i + 1).padStart(4, '0')}`,
      name: `${pick(FIRST_NAMES, rnd())} ${pick(LAST_NAMES, rnd())}`,
      age,
      gender: tpl.Gender === 'Male' || tpl.Gender === 'Female' ? tpl.Gender : pick(['Male', 'Female'], rnd()),
      arrivedAt,
      complaint: tpl.Chief_Complaint,
      priority,
      flag: vitalsFlag(tpl),
      doctor: pick(DOCTORS, rnd()),
      wait: WAIT[priority] * (0.4 + 1.2 * rnd()),
      assess: 10 * (0.6 + 0.8 * rnd()),
      treat: TREAT[priority] * (0.6 + 0.8 * rnd()),
      obs,
      esc: 0,
      tpl: TEMPLATES.indexOf(tpl),
      outcome: 'Home',
    }
    const slip = anomalyFor(plan.id)?.entered.Age_Years
    if (slip !== undefined && slip !== null) plan.age = slip
    plan.esc = rnd()
    plan.outcome = outcomeFor(priority, (plan.esc * 997) % 1)
    return plan
  })
}

type Stage = PatientStatus

function rawStage(p: Plan, t: number): Stage {
  const m = (t - p.arrivedAt) / MIN
  if (m < p.wait) return 'Waiting'
  if (m < p.wait + p.assess) return 'In assessment'
  if (m < p.wait + p.assess + p.treat) return 'In treatment'
  if (m < p.wait + p.assess + p.treat + p.obs) return 'Observation'
  return 'Discharged'
}

const PREFERRED: Record<Severity, ZoneName[]> = {
  Critical: ['Resus', 'Acute'],
  High: ['Acute', 'Minor'],
  Moderate: ['Acute', 'Minor'],
  Low: ['Minor', 'Acute'],
}
const RANK: Record<Severity, number> = { Critical: 0, High: 1, Moderate: 2, Low: 3 }
const ACTIVE_WINDOW = 14 * HOUR
/** Minutes after arrival when each flag comes on. The waiting rules use rounded minutes, hence the halves. */
const REVIEW_AFTER = { Critical: 5.5, High: 20.5 }
const STUCK_AFTER = 10.5
const SENIOR_CALL_AFTER = 20

function stateAt(plans: Plan[], t: number): Encounter[] {
  const out: Encounter[] = []
  const candidates: { p: Plan; stage: Stage }[] = []
  const stageOf = new Map<string, Stage>()
  for (const p of plans) {
    if (p.arrivedAt > t) break
    if (t - p.arrivedAt > ACTIVE_WINDOW) { stageOf.set(p.id, 'Discharged'); continue }
    const stage = rawStage(p, t)
    stageOf.set(p.id, stage)
    if (stage === 'In assessment' || stage === 'In treatment' || stage === 'Observation') candidates.push({ p, stage })
  }
  // Allocate rooms: most urgent first, then longest in department.
  candidates.sort((a, b) => RANK[a.p.priority] - RANK[b.p.priority] || a.p.arrivedAt - b.p.arrivedAt)
  const free: Record<ZoneName, number> = { ...ZONE_SIZES }
  const zoneOf = new Map<string, ZoneName>()
  for (const { p, stage } of candidates) {
    const order: ZoneName[] = stage === 'Observation' ? ['Observation', 'Minor'] : PREFERRED[p.priority]
    const z = order.find((name) => free[name] > 0)
    if (z) { free[z]--; zoneOf.set(p.id, z) } else stageOf.set(p.id, 'Waiting')
  }
  for (const p of plans) {
    if (p.arrivedAt > t) break
    const status = stageOf.get(p.id) ?? 'Discharged'
    const active = status !== 'Discharged'
    const waitedMin = status === 'Waiting' ? Math.max(0, Math.round((t - p.arrivedAt) / MIN)) : 0
    const urgentReview = status === 'Waiting' && (p.priority === 'Critical' ? waitedMin > 5 : p.priority === 'High' ? waitedMin > 20 : false)
    const stuck = status === 'Waiting' && p.priority === 'Critical' && waitedMin > 10
    const seniorCall = active && p.priority === 'Critical' && p.esc < 0.3 && t - p.arrivedAt >= SENIOR_CALL_AFTER * MIN
    out.push({
      id: p.id, name: p.name, age: p.age, gender: p.gender, arrivedAt: p.arrivedAt, complaint: p.complaint,
      priority: p.priority, status, zone: zoneOf.get(p.id) ?? null,
      doctor: status === 'Waiting' ? null : p.doctor,
      flag: p.flag, waitedMin, urgentReview,
      escalated: stuck || seniorCall,
      escalationNote: stuck ? `Waiting ${waitedMin} min for a room` : seniorCall ? 'Senior physician called' : null,
      tpl: p.tpl,
      outcome: p.outcome,
      asOf: t,
      times: {
        // Triage comes before anyone is seen. Rounding down keeps a reached stage out of the future.
        triagedAt: p.arrivedAt + Math.min(2 + Math.floor(p.esc * 4), Math.floor(p.wait)) * MIN,
        treatmentAt: p.arrivedAt + Math.floor(p.wait) * MIN,
        observationAt: p.obs > 0 ? p.arrivedAt + Math.floor(p.wait + p.assess + p.treat) * MIN : null,
        endAt: p.arrivedAt + Math.floor(p.wait + p.assess + p.treat + p.obs) * MIN,
        reviewDueAt: urgentReview ? p.arrivedAt + REVIEW_AFTER[p.priority === 'Critical' ? 'Critical' : 'High'] * MIN : null,
        escalatedAt: stuck ? p.arrivedAt + STUCK_AFTER * MIN : seniorCall ? p.arrivedAt + SENIOR_CALL_AFTER * MIN : null,
      },
    })
  }
  return out
}

function liveCounts(list: Encounter[]): LiveCounts {
  let waiting = 0, treatment = 0, occupied = 0
  for (const e of list) {
    if (e.status === 'Waiting') waiting++
    if (e.status === 'In treatment') treatment++
    if (e.zone) occupied++
  }
  return { waiting, treatment, occupied }
}

export function buildSnapshot(plans: Plan[], now: number): Snapshot {
  const encounters = stateAt(plans, now)
  const zones: Zone[] = (Object.keys(ZONE_SIZES) as ZoneName[]).map((name) => ({
    name, total: ZONE_SIZES[name], occupied: encounters.filter((e) => e.zone === name).length,
  }))
  const earlierEncounters = stateAt(plans, now - HOUR)
  return { now, encounters: encounters.reverse(), zones, earlier: liveCounts(earlierEncounters), earlierEncounters }
}

export type { Plan }

/** Allowed values for the registration form, taken from the dataset's own vocabulary. */
export const DATASET_LISTS = {
  complaints: sample.agg.complaint_list as string[],
  histories: sample.agg.history_list as string[],
  arrivalModes: Object.keys(sample.agg.arrival) as string[],
}
