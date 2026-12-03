import type { Severity } from '@/types/triage'
import type { TriageView } from '@/lib/ml'
import { CATEGORY_META, isOpen } from '@/lib/validation'
import type { Overrides } from '@/lib/verification'
import { hashId } from './anomalies'
import { baseIssues, resolveIssues, SYSTEM_STAFF } from './issues'
import type { PriorityOf } from './selectors'
import type { Encounter, Snapshot } from './types'

type Triage = (e: Encounter) => Pick<TriageView, 'decision' | 'ml' | 'events'>

/** The first time staff set this patient to Critical in this session, if they did. */
const criticalSetAt = (t: ReturnType<Triage>) => t.events.filter((x) => x.action === 'confirm' && x.priority === 'Critical').reduce<number | null>((first, x) => (first == null || x.at < first ? x.at : first), null)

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
export interface AlertOverride { status: AlertStatus; events: AlertEvent[]
  /** Whether a seeded acknowledgement was already on the alert when staff first acted. */
  seededAck: boolean }
export type AlertOverrides = Record<string, AlertOverride>

export interface CenterAlert {
  id: string
  kind: AlertKind
  severity: Severity
  patientId: string
  name: string
  description: string
  createdAt: number
  status: AlertStatus
  staff: string
  events: AlertEvent[]
  resolvedAt: number | null
}

const MIN = 60_000
const NURSES = ['Nurse Ayesha Khan (demo)', 'Nurse Bilal Hussain (demo)', 'Nurse Rubina Shah (demo)', 'Nurse Imran Qureshi (demo)']
const urgent = (p: Severity | null) => p === 'Critical' || p === 'High'
/** How serious the alert is, given the patient's priority right now. */
const SEV: Record<AlertKind, (p: Severity | null) => Severity> = {
  critical: () => 'Critical',
  escalation: () => 'High',
  review: (p) => (p === 'Critical' ? 'Critical' : 'High'),
  vitals: (p) => (urgent(p) ? 'High' : 'Moderate'),
  unverified: (p) => (urgent(p) ? 'High' : 'Moderate'),
  missing: () => 'Moderate',
}
export const SEVERITY_ORDER: Severity[] = ['Critical', 'High', 'Moderate', 'Low']
export const WINDOW_MS = 24 * 60 * MIN

function build(e: Encounter, kind: AlertKind, vo: Overrides, ao: AlertOverrides, triage: Triage, priorityOf: PriorityOf): CenterAlert | null {
  const id = `${kind}:${e.id}`
  const h = hashId(id)
  const nurse = NURSES[h % NURSES.length]!
  const clinical = e.doctor ?? 'Charge nurse (demo)'
  let createdAt = e.arrivedAt
  let description = ''
  let staff = clinical
  let autoResolved: { at: number; staff: string; note: string } | null = null

  if (kind === 'critical') {
    const view = triage(e)
    const { decision, ml } = view
    const confirmed = decision?.priority === 'Critical'
    createdAt = ml.predicted === 'Critical' ? Math.min(e.times.triagedAt, ml.assessedAt ?? e.times.triagedAt) : criticalSetAt(view) ?? decision?.at ?? e.arrivedAt
    description = `${e.complaint}. ${confirmed ? 'Clinician-confirmed Critical priority.' : !decision ? 'Simulated ML category Critical, not confirmed.' : ml.predicted === 'Critical' ? `Simulated ML suggested Critical; a clinician confirmed ${decision.priority}.` : `Changed from Critical to ${decision.priority} by a clinician.`}`
    // A clinician who decides otherwise closes the alert. It stays in the history instead of vanishing.
    if (decision && !confirmed) autoResolved = { at: decision.at, staff: decision.by, note: `Closed when a clinician confirmed ${decision.priority}.` }
  }
  else if (kind === 'vitals') { description = `${e.flag}. Flagged vital sign.` }
  else if (kind === 'review') { createdAt = e.times.reviewDueAt ?? e.arrivedAt; description = `Waiting ${e.waitedMin} min for urgent review. ${e.complaint}.` }
  else if (kind === 'escalation') { createdAt = e.times.escalatedAt ?? e.arrivedAt; description = e.escalationNote ?? 'Escalated.' }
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

  const ov = ao[id]
  // The seeded acknowledgement only exists once its time has come, and never appears after staff have acted.
  const ackAt = createdAt + (3 + (h % 9)) * MIN
  if (status === 'open' && h % 100 < 35 && (ov ? ov.seededAck : ackAt <= e.asOf)) { status = 'acknowledged'; events.push({ id: `${id}:a`, at: ackAt, staff: clinical, action: 'acknowledged' }) }
  if (ov) {
    events.push(...ov.events)
    // An earlier acknowledgement cannot reopen an alert that has since closed itself.
    if (!autoResolved || ov.status === 'resolved') status = ov.status
    if (ov.status === 'resolved') resolvedAt = ov.events[ov.events.length - 1]!.at
  }
  return { id, kind, severity: SEV[kind](priorityOf(e)), patientId: e.id, name: e.name, description, createdAt, status, staff, events, resolvedAt }
}

const applies = (e: Encounter, k: AlertKind, triage: Triage, priorityOf: PriorityOf) => (k === 'critical' ? priorityOf(e) === 'Critical' || triage(e).ml.predicted === 'Critical' || criticalSetAt(triage(e)) != null : k === 'vitals' ? !!e.flag : k === 'review' ? e.urgentReview : k === 'escalation' ? e.escalated : true)

/** Alerts for patients who arrived in the last 24 hours. */
export function deriveAlerts(s: Snapshot, vo: Overrides, ao: AlertOverrides, triage: Triage, priorityOf: PriorityOf): CenterAlert[] {
  const out: CenterAlert[] = []
  for (const e of s.encounters) {
    if (e.arrivedAt < s.now - WINDOW_MS) break
    for (const k of ALERT_KINDS) {
      if (!applies(e, k, triage, priorityOf)) continue
      const a = build(e, k, vo, ao, triage, priorityOf)
      if (a) out.push(a)
    }
  }
  return out.sort((a, b) => Number(a.status === 'resolved') - Number(b.status === 'resolved') || SEVERITY_ORDER.indexOf(a.severity) - SEVERITY_ORDER.indexOf(b.severity) || b.createdAt - a.createdAt)
}
