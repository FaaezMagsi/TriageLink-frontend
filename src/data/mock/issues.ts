import { validateEntered, CATEGORY_META, sortIssues, isConfirmed, type IssueCategory, type VerificationStatus } from '@/lib/validation'
import { issueKey, type IssueEvent, type Overrides, type PatientIssue } from '@/lib/verification'
import { DOCTORS } from './names'
import { anomalyFor, hashId } from './anomalies'
import { getEntered } from './records'
import type { Encounter } from './types'

const MIN = 60_000
const NURSES = ['Nurse Ayesha Khan (demo)', 'Nurse Bilal Hussain (demo)', 'Nurse Rubina Shah (demo)', 'Nurse Imran Qureshi (demo)']
export const SYSTEM_STAFF = 'Automatic check'
export const CURRENT_STAFF = 'Dr. Sana Malik'

/** Seeded history so the screens show a realistic mix. Deterministic from the patient and field. Entirely fictional. */
function seed(e: Encounter, field: string, category: string, original: number | null): { status: VerificationStatus; corrected: number | null; history: IssueEvent[] } {
  const h = hashId(`${e.id}:${field}`)
  const roll = h % 100
  const nurse = NURSES[h % NURSES.length]!
  const doctor = e.doctor ?? DOCTORS[h % DOCTORS.length]!
  const at = (m: number) => e.arrivedAt + m * MIN
  const id = (n: string) => `${e.id}:${field}:${n}`
  // A value is checked as it is entered, so the flag is as old as the arrival.
  const history: IssueEvent[] = [{ id: id('d'), at: e.arrivedAt, staff: SYSTEM_STAFF, action: 'detected', note: 'Flagged when the value was entered.', to: original }]
  if (roll < 12) { // pending review: someone has been asked to look
    history.push({ id: id('f'), at: at(5 + (h % 6)), staff: nurse, action: 'flagged', note: 'Sent for a second check.' })
    return { status: 'pending', corrected: null, history }
  }
  if (roll < 30) { // resolved by staff
    const fix = anomalyFor(e.id)?.rechecked[field as never] as number | undefined
    if (CATEGORY_META[category as IssueCategory].canVerifyAsEntered) {
      history.push({ id: id('v'), at: at(12 + (h % 25)), staff: doctor, action: 'verified', note: 'Re-measured at the bedside. Same reading.' })
      return { status: 'verified', corrected: null, history }
    }
    if (fix !== undefined) {
      history.push({ id: id('c'), at: at(10 + (h % 20)), staff: nurse, action: 'corrected', note: 'Re-measured at the bedside and re-entered.', from: original, to: fix })
      return { status: 'corrected', corrected: fix, history }
    }
    history.push({ id: id('r'), at: at(12 + (h % 20)), staff: nurse, action: 'reviewed', note: 'Could not be measured on arrival.' })
    return { status: 'reviewed', corrected: null, history }
  }
  return { status: 'unverified', corrected: null, history }
}

const cache = new Map<string, PatientIssue[]>()

/** The whole seeded story for one patient, including steps that may still lie ahead. */
function plannedIssues(e: Encounter): PatientIssue[] {
  const hit = cache.get(e.id)
  if (hit) return hit
  const list = sortIssues(validateEntered(getEntered(e))).map((v): PatientIssue => {
    const s = seed(e, v.field, v.category, v.original)
    const last = s.history[s.history.length - 1]!
    return { ...v, key: issueKey(e.id, v.field), patientId: e.id, status: s.status, corrected: s.corrected, history: s.history, updatedAt: last.at, staff: last.staff }
  })
  cache.set(e.id, list)
  return list
}

/** The issue with only its first `count` seeded steps. Without its follow-up step a value is simply unverified. */
function upTo(i: PatientIssue, count: number): PatientIssue {
  if (count >= i.history.length) return i
  const history = i.history.slice(0, count)
  const last = history[history.length - 1]!
  return { ...i, status: 'unverified', corrected: null, history, updatedAt: last.at, staff: last.staff }
}
const happened = (i: PatientIssue, until: number) => upTo(i, i.history.filter((h) => h.at <= until).length)

/** Issues for one patient before any change made in this browser session: only what has happened by now. */
export function baseIssues(e: Encounter): PatientIssue[] {
  return plannedIssues(e).map((i) => happened(i, e.asOf))
}

/** Base issues with this session's staff actions applied on top. */
export function resolveIssues(e: Encounter, overrides: Overrides): PatientIssue[] {
  return plannedIssues(e).map((planned) => {
    const o = overrides[planned.key]
    if (!o) return happened(planned, e.asOf)
    // Once staff have acted, no later seeded step is added behind their back.
    const b = upTo(planned, o.seeded)
    const history = [...b.history, ...o.events]
    const last = history[history.length - 1]!
    return { ...b, status: o.status, corrected: o.corrected, history, updatedAt: last.at, staff: last.staff }
  })
}

/** Value to use for a field: the corrected value only after staff corrected it, otherwise exactly what was entered. */
export function effectiveEntered(e: Encounter, issues: PatientIssue[]) {
  const entered = getEntered(e)
  const vitals = { ...entered.vitals }
  let age = entered.age
  for (const i of issues) {
    if (i.status !== 'corrected' || i.corrected == null) continue
    if (i.field === 'Age_Years') age = i.corrected
    else vitals[i.field] = i.corrected
  }
  return { age, vitals }
}
export { isConfirmed }
