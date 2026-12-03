import type { Severity } from '@/types/triage'
import { CATEGORY_META, isOpen } from '@/lib/validation'
import type { Overrides } from '@/lib/verification'
import { hashId } from './anomalies'
import { baseIssues, resolveIssues, SYSTEM_STAFF } from './issues'
import type { Encounter, Snapshot } from './types'

/** Alert centre model. Alerts are derived from the simulated patients, so they always agree with the rest of the app.
 *  Everything here is simulated demonstration data. */
export type AlertKind = 'critical' | 'vitals' | 'missing' | 'unverified' | 'review' | 'escalation'
export const ALERT_KINDS: AlertKind[] = ['critical', 'escalation', 'review', 'unverified', 'vitals', 'missing']
export const ALERT_LABEL: Record<AlertKind, string> = {
  critical: 'Critical triage priority', vitals: 'Unusual vital signs', missing: 'Missing assessment information',
  unverified: 'Unverified patient information', review: 'Urgent clinician review', escalation: 'Escalation event',
}
/** Data-quality alerts close themselves when staff verify, correct or review the values. */
export const isDataAlert = (k: AlertKind) => k === 'missing' || k === 'unverified'

export type AlertStatus = 'open' | 'acknowledged' | 'resolved'
export interface AlertEvent { id: string; at: number; staff: string; action: 'created' | 'acknowledged' | 'resolved'; note?: string }
export interface AlertOverride { status: AlertStatus; events: AlertEvent[] }
export type AlertOverrides = Record<string, AlertOverride>

export interface CenterAlert {
  id: string
  kind: AlertKind
  severity: Severity
  patientId: string
  name: string
  patientPriority: Severity
  description: string
  createdAt: number
  status: AlertStatus
  staff: string
  events: AlertEvent[]
  resolvedAt: number | null
}

const MIN = 60_000
const NURSES = ['Nurse Ayesha Khan (demo)', 'Nurse Bilal Hussain (demo)', 'Nurse Rubina Shah (demo)', 'Nurse Imran Qureshi (demo)']
const SEV: Record<AlertKind, (e: Encounter) => Severity> = {
  critical: () => 'Critical',
  escalation: () => 'High',
  review: (e) => (e.priority === 'Critical' ? 'Critical' : 'High'),
  vitals: (e) => (e.priority === 'Critical' || e.priority === 'High' ? 'High' : 'Moderate'),
  unverified: (e) => (e.priority === 'Critical' || e.priority === 'High' ? 'High' : 'Moderate'),
  missing: () => 'Moderate',
}
export const SEVERITY_ORDER: Severity[] = ['Critical', 'High', 'Moderate', 'Low']
export const WINDOW_MS = 24 * 60 * MIN

function build(e: Encounter, kind: AlertKind, vo: Overrides, ao: AlertOverrides): CenterAlert | null {
  const id = `${kind}:${e.id}`
  const h = hashId(id)
  const nurse = NURSES[h % NURSES.length]!
  const clinical = e.doctor ?? 'Charge nurse (demo)'
  let createdAt = e.arrivedAt + MIN
  let description = ''
  let staff = clinical
  let autoResolved: { at: number; staff: string; note: string } | null = null

  if (kind === 'critical') { createdAt = e.times.triagedAt; description = `${e.complaint}. Recorded as Critical priority.` }
  else if (kind === 'vitals') { createdAt = e.arrivedAt + 2 * MIN; description = `${e.flag}. Flagged vital sign.` }
  else if (kind === 'review') { createdAt = e.arrivedAt + 10 * MIN; description = `Waiting ${e.waitedMin} min for urgent review. ${e.complaint}.` }
  else if (kind === 'escalation') { createdAt = e.arrivedAt + 20 * MIN; description = e.escalationNote ?? 'Escalated.' }
  else {
    staff = nurse
    const base = baseIssues(e).filter((i) => (kind === 'missing' ? i.category === 'missing' : CATEGORY_META[i.category].blocksModel))
    if (base.length === 0) return null
    createdAt = base[0]!.history[0]!.at
    const now = resolveIssues(e, vo).filter((i) => (kind === 'missing' ? i.category === 'missing' : CATEGORY_META[i.category].blocksModel))
    description = kind === 'missing'
      ? `Missing: ${base.map((i) => i.label.toLowerCase()).join(', ')}.`
      : `Unverified: ${base.map((i) => `${i.label.toLowerCase()} ${i.original} ${i.unit} (${CATEGORY_META[i.category].label.toLowerCase()})`).join('; ')}.`
    if (now.every((i) => !isOpen(i.status))) {
      const last = now.flatMap((i) => i.history).sort((a, b) => b.at - a.at)[0]!
      autoResolved = { at: last.at, staff: last.staff, note: 'All values verified, corrected or reviewed.' }
    }
  }

  const events: AlertEvent[] = [{ id: `${id}:c`, at: createdAt, staff: SYSTEM_STAFF, action: 'created', note: 'Raised automatically from the simulated record.' }]
  let status: AlertStatus = 'open'
  let resolvedAt: number | null = null
  if (autoResolved) { status = 'resolved'; resolvedAt = autoResolved.at; events.push({ id: `${id}:r`, at: autoResolved.at, staff: autoResolved.staff, action: 'resolved', note: autoResolved.note }) }
  else if (e.status === 'Discharged' && !isDataAlert(kind)) { status = 'resolved'; resolvedAt = e.times.endAt; events.push({ id: `${id}:r`, at: e.times.endAt, staff: clinical, action: 'resolved', note: 'Closed when the patient was discharged.' }) }
  else if (h % 100 < 35) { status = 'acknowledged'; events.push({ id: `${id}:a`, at: createdAt + (3 + (h % 9)) * MIN, staff: clinical, action: 'acknowledged' }) }

  const ov = ao[id]
  if (ov) { status = ov.status; events.push(...ov.events); if (ov.status === 'resolved') resolvedAt = ov.events[ov.events.length - 1]!.at }
  return { id, kind, severity: SEV[kind](e), patientId: e.id, name: e.name, patientPriority: e.priority, description, createdAt, status, staff, events, resolvedAt }
}

const applies = (e: Encounter, k: AlertKind) => (k === 'critical' ? e.priority === 'Critical' : k === 'vitals' ? !!e.flag : k === 'review' ? e.urgentReview : k === 'escalation' ? e.escalated : true)

/** Alerts for patients who arrived in the last 24 hours. */
export function deriveAlerts(s: Snapshot, vo: Overrides, ao: AlertOverrides): CenterAlert[] {
  const out: CenterAlert[] = []
  for (const e of s.encounters) {
    if (e.arrivedAt < s.now - WINDOW_MS) break
    for (const k of ALERT_KINDS) {
      if (!applies(e, k)) continue
      const a = build(e, k, vo, ao)
      if (a) out.push(a)
    }
  }
  return out.sort((a, b) => Number(a.status === 'resolved') - Number(b.status === 'resolved') || SEVERITY_ORDER.indexOf(a.severity) - SEVERITY_ORDER.indexOf(b.severity) || b.createdAt - a.createdAt)
}
