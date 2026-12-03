import type { PatientRecord } from '@/data/mock'
import { VITALS } from '@/lib/vitals'
import { currentValue, issueByField, type PatientIssue } from '@/lib/verification'
import type { FieldKey } from '@/lib/validation'

export interface InitialField { field: string; label: string; value: string; unit: string; missing: boolean; issue?: PatientIssue; original?: string }

const text = (n: number | null, unit: string) => (n == null ? 'Not recorded' : `${n} ${unit}`.trim())

/** The 13 fields the triage model may use. This list is the allow-list: nothing recorded after assessment belongs here.
 *  A corrected value replaces the entry only after staff corrected it. The original stays visible. */
export function initialFields(r: PatientRecord, issues: PatientIssue[]): InitialField[] {
  const e = r.encounter
  const by = issueByField(issues)
  const num = (key: FieldKey, entered: number | null, unit: string, label: string, field: string): InitialField => {
    const issue = by[key]
    const shown = issue ? currentValue(issue) : entered
    return { field, label, value: text(shown, unit), unit, missing: shown == null, issue, original: issue?.status === 'corrected' ? text(issue.original, unit) : undefined }
  }
  const gender = e.gender === 'Male' || e.gender === 'Female' ? e.gender : 'Not recorded'
  return [
    num('Age_Years', e.age, e.age === 1 ? 'year' : 'years', 'Age', 'Age_Years'),
    { field: 'Gender', label: 'Gender', value: gender, unit: '', missing: gender === 'Not recorded' },
    { field: 'Arrival_Mode', label: 'Arrival mode', value: r.arrivalMode, unit: '', missing: false },
    { field: 'Chief_Complaint', label: 'Chief complaint', value: e.complaint, unit: '', missing: false },
    { field: 'Medical_History', label: 'Medical history', value: r.medicalHistory, unit: '', missing: r.medicalHistory === 'Not recorded' },
    ...VITALS.map((v) => num(v.key, r.vitals[v.key], v.unit, v.label, v.key)),
  ]
}
