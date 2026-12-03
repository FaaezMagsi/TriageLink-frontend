import { VITALS, VITAL_BY_KEY, type VitalSpec } from './vitals'

/**
 * Central validation logic. Every screen (registration, patient list, patient details, triage queue,
 * dashboard, ML tab) asks this file what is wrong with a value. Nothing here ever changes a value:
 * it only describes a problem. The original entry is always kept.
 */

export const THRESHOLD_NOTICE =
  'These thresholds are demonstration settings chosen for design review. They have not been clinically validated and must be reviewed by clinical staff before any real use.'

export type IssueCategory = 'missing' | 'invalid' | 'suspicious' | 'unit-mismatch' | 'needs-verification'
export const CATEGORIES: IssueCategory[] = ['missing', 'invalid', 'suspicious', 'unit-mismatch', 'needs-verification']

export const CATEGORY_META: Record<IssueCategory, { label: string; plural: string; meaning: string; blocksModel: boolean; canVerifyAsEntered: boolean; rank: number }> = {
  invalid: { label: 'Invalid value', plural: 'Invalid values', meaning: 'Not possible for a living patient. Most likely a typing or device error.', blocksModel: true, canVerifyAsEntered: false, rank: 0 },
  'unit-mismatch': { label: 'Possible unit mismatch', plural: 'Possible unit mismatches', meaning: 'The number would make sense in a different unit. It is never converted automatically.', blocksModel: true, canVerifyAsEntered: false, rank: 1 },
  'needs-verification': { label: 'Needs staff verification', plural: 'Need staff verification', meaning: 'Possible, but extreme enough that a person should confirm it before it is used for triage.', blocksModel: true, canVerifyAsEntered: true, rank: 2 },
  suspicious: { label: 'Suspicious value', plural: 'Suspicious values', meaning: 'Outside the usual range but possible. A quick re-check is enough.', blocksModel: false, canVerifyAsEntered: true, rank: 3 },
  missing: { label: 'Missing value', plural: 'Missing values', meaning: 'Nothing was recorded.', blocksModel: false, canVerifyAsEntered: false, rank: 4 },
}

export type VerificationStatus = 'unverified' | 'pending' | 'verified' | 'corrected' | 'reviewed'
export const STATUS_META: Record<VerificationStatus, { label: string; meaning: string }> = {
  unverified: { label: 'Unverified', meaning: 'Entered, flagged, and not yet looked at by staff.' },
  pending: { label: 'Pending review', meaning: 'Assigned to a staff member and waiting for their decision.' },
  verified: { label: 'Verified', meaning: 'Staff confirmed the value as entered.' },
  corrected: { label: 'Corrected after verification', meaning: 'Staff replaced the value. The original entry is kept.' },
  reviewed: { label: 'Reviewed, not confirmed', meaning: 'Staff looked at it but did not confirm the value.' },
}
export const isOpen = (s: VerificationStatus) => s === 'unverified' || s === 'pending'
export const isConfirmed = (s: VerificationStatus) => s === 'verified' || s === 'corrected'

export type FieldKey = VitalSpec['key'] | 'Age_Years'
export interface FieldDef { key: FieldKey; label: string; short: string; unit: string; hard: [number, number]; usual: [number, number]; extreme: [number, number] | null; integer: boolean; step: string }

/** Two bands inside the possible range:
 *  `usual`   = common in an emergency department. Outside it: Suspicious (quick re-check).
 *  `extreme` = outer limit. Outside it: Needs staff verification (possible, but rare enough to confirm).
 *  Sick patients often have abnormal vitals, so these bands are much wider than a healthy adult's normal range:
 *  a low oxygen level or fast heart rate is a clinical finding, not a data-entry error. Demo values only. */
const BANDS: Partial<Record<FieldKey, { usual: [number, number]; extreme: [number, number] | null }>> = {
  Age_Years: { usual: [0, 105], extreme: null },
  Heart_Rate_bpm: { usual: [35, 180], extreme: [25, 220] },
  Systolic_BP_mmHg: { usual: [70, 220], extreme: [50, 260] },
  Diastolic_BP_mmHg: { usual: [30, 130], extreme: [20, 150] },
  Respiratory_Rate_per_min: { usual: [6, 40], extreme: [4, 60] },
  SpO2_percent: { usual: [80, 100], extreme: [60, 100] },
  Temperature_C: { usual: [34.5, 40.5], extreme: [32, 42] },
  Pain_Score_0_10: { usual: [0, 10], extreme: null },
  GCS_3_15: { usual: [3, 15], extreme: null },
}
const AGE: FieldDef = { key: 'Age_Years', label: 'Age', short: 'Age', unit: 'years', hard: [0, 120], usual: [0, 105], extreme: null, integer: true, step: '1' }
export const FIELDS: FieldDef[] = [
  AGE,
  ...VITALS.map((v): FieldDef => ({ key: v.key, label: v.label, short: v.short, unit: v.unit, hard: v.hard, usual: BANDS[v.key]?.usual ?? v.usual, extreme: BANDS[v.key]?.extreme ?? null, integer: v.integer, step: v.step })),
]
export const FIELD_BY_KEY = Object.fromEntries(FIELDS.map((f) => [f.key, f])) as Record<FieldKey, FieldDef>

export interface Entered { age: number | null; vitals: Record<VitalSpec['key'], number | null> }
export interface ValueIssue { field: FieldKey; label: string; unit: string; original: number | null; category: IssueCategory; explanation: string }

const fmt = (f: FieldDef, v: number) => `${v} ${f.unit}`

/** Does this number look like the right quantity in another unit? Returns a short note, never a converted value to store. */
function unitHint(f: FieldDef, v: number): string | null {
  switch (f.key) {
    case 'Temperature_C': return v > 45 && v <= 115 ? `${v} would be a normal body temperature in °F (about ${((v - 32) * 5 / 9).toFixed(1)} °C). The entry was not converted.` : null
    case 'SpO2_percent': return v > 0 && v <= 1 ? `${v} may be a fraction instead of a percentage (for example 0.97 for 97%). The entry was not converted.` : null
    case 'Systolic_BP_mmHg': return v >= 5 && v < 40 ? `${v} is far too low for mmHg but could be in kPa or in tens of mmHg. The entry was not converted.` : null
    case 'Diastolic_BP_mmHg': return v >= 5 && v < 20 ? `${v} is far too low for mmHg but could be in kPa or in tens of mmHg. The entry was not converted.` : null
    case 'Pain_Score_0_10': return v > 10 && v <= 100 ? `${v} may come from a 0 to 100 pain scale. This field uses 0 to 10. The entry was not converted.` : null
    case 'Age_Years': return v > 120 && v <= 1440 ? `${v} may be an age in months. This field uses years. The entry was not converted.` : null
    default: return null
  }
}

/** Check one value on its own. */
export function validateField(key: FieldKey, value: number | null | undefined): ValueIssue | null {
  const f = FIELD_BY_KEY[key]
  const base = { field: key, label: f.label, unit: f.unit }
  if (value == null || Number.isNaN(value)) return { ...base, original: null, category: 'missing', explanation: `No ${f.label.toLowerCase()} was recorded. Measure it again if the patient's condition allows.` }
  const hint = unitHint(f, value)
  if (hint) return { ...base, original: value, category: 'unit-mismatch', explanation: hint }
  if (value < f.hard[0] || value > f.hard[1]) return { ...base, original: value, category: 'invalid', explanation: `${fmt(f, value)} is not possible. The accepted range is ${f.hard[0]} to ${f.hard[1]} ${f.unit}. Re-measure or re-enter it. It was not replaced.` }
  if (f.integer && !Number.isInteger(value)) return { ...base, original: value, category: 'invalid', explanation: `${f.label} is recorded in whole numbers. ${value} was not rounded.` }
  if (f.extreme && (value < f.extreme[0] || value > f.extreme[1])) return { ...base, original: value, category: 'needs-verification', explanation: `${fmt(f, value)} is possible but extreme (demo limit ${f.extreme[0]} to ${f.extreme[1]} ${f.unit}). It changes how urgent the patient looks, so staff should confirm it.` }
  if (value < f.usual[0] || value > f.usual[1]) return { ...base, original: value, category: 'suspicious', explanation: `${fmt(f, value)} is outside the usual range of ${f.usual[0]} to ${f.usual[1]} ${f.unit}. Check the measurement.` }
  return null
}

/** Check a whole set of entered values, including the relationship between the two blood pressures. */
export function validateEntered(x: Entered): ValueIssue[] {
  const out: ValueIssue[] = []
  const push = (i: ValueIssue | null) => { if (i) out.push(i) }
  push(validateField('Age_Years', x.age))
  for (const v of VITALS) push(validateField(v.key, x.vitals[v.key]))
  const s = x.vitals.Systolic_BP_mmHg, d = x.vitals.Diastolic_BP_mmHg
  const ok = (k: FieldKey, n: number | null) => n != null && !validateFieldHard(k, n)
  if (s != null && d != null && ok('Systolic_BP_mmHg', s) && ok('Diastolic_BP_mmHg', d) && d >= s && !out.some((i) => i.field === 'Diastolic_BP_mmHg' && i.category === 'invalid')) {
    out.push({ field: 'Diastolic_BP_mmHg', label: VITAL_BY_KEY.Diastolic_BP_mmHg.label, unit: 'mmHg', original: d, category: 'invalid', explanation: `Diastolic (${d}) is not lower than systolic (${s}). One of the two readings is wrong, and the system cannot tell which. Check both.` })
  }
  return out
}
function validateFieldHard(k: FieldKey, n: number) { const i = validateField(k, n); return i && (i.category === 'invalid' || i.category === 'unit-mismatch') }

export const sortIssues = <T extends { category: IssueCategory }>(list: T[]) => [...list].sort((a, b) => CATEGORY_META[a.category].rank - CATEGORY_META[b.category].rank)
export const blocksModel = (c: IssueCategory) => CATEGORY_META[c].blocksModel
