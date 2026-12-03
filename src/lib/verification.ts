import { CATEGORIES, CATEGORY_META, isConfirmed, isOpen, type FieldKey, type IssueCategory, type ValueIssue, type VerificationStatus } from './validation'

export type EventAction = 'detected' | 'flagged' | 'verified' | 'corrected' | 'reviewed'
export interface IssueEvent { id: string; at: number; staff: string; action: EventAction; note?: string; from?: number | null; to?: number | null }

/** One flagged value on one patient, with everything the verification screens show. */
export interface PatientIssue extends ValueIssue {
  key: string
  patientId: string
  status: VerificationStatus
  /** Replacement entered by staff after verification. The original is never overwritten. */
  corrected: number | null
  updatedAt: number
  staff: string
  history: IssueEvent[]
}

export interface IssueOverride { status: VerificationStatus; corrected: number | null; events: IssueEvent[]
  /** How many seeded history steps staff could see when they first acted. */
  seeded: number }
export type Overrides = Record<string, IssueOverride>

export const issueKey = (patientId: string, field: FieldKey) => `${patientId}:${field}`

/** The value to show as current. Falls back to the original only when it has not been corrected. */
export const currentValue = (i: PatientIssue): number | null => (i.status === 'corrected' ? i.corrected : i.original)

export type RecordState = 'clean' | 'requires' | 'verified'
export interface PatientSummary {
  total: number
  open: number
  pending: number
  /** Open issues by category. */
  open_by: Record<IssueCategory, number>
  /** Issues that stop the model from using the values until staff confirm them. */
  blocking: number
  state: RecordState
}

export function summarize(issues: PatientIssue[]): PatientSummary {
  const open_by = Object.fromEntries(CATEGORIES.map((c) => [c, 0])) as Record<IssueCategory, number>
  let open = 0, pending = 0, blocking = 0
  for (const i of issues) {
    if (isOpen(i.status)) { open++; open_by[i.category]++; if (i.status === 'pending') pending++ }
    if (CATEGORY_META[i.category].blocksModel && !isConfirmed(i.status)) blocking++
  }
  return { total: issues.length, open, pending, open_by, blocking, state: issues.length === 0 ? 'clean' : open > 0 ? 'requires' : 'verified' }
}

/** Short text for a patient: "2 values to verify". */
export function summaryText(s: PatientSummary): string {
  if (s.state === 'clean') return 'No data issues'
  if (s.state === 'verified') return 'All flags resolved'
  return `${s.open} ${s.open === 1 ? 'value' : 'values'} to verify`
}

export const issueByField = (issues: PatientIssue[]) => Object.fromEntries(issues.map((i) => [i.field, i])) as Partial<Record<FieldKey, PatientIssue>>

/** Is this input a confirmed value? True when nothing was flagged, or staff verified or corrected it. */
