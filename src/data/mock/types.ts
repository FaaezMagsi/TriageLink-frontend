import type { Severity } from '@/types/triage'

export type PatientStatus = 'Waiting' | 'In assessment' | 'In treatment' | 'Observation' | 'Discharged'
export const STATUSES: PatientStatus[] = ['Waiting', 'In assessment', 'In treatment', 'Observation', 'Discharged']

export type RangeKey = 'today' | '24h' | '7d' | '30d'
export const RANGES: { value: RangeKey; label: string; long: string }[] = [
  { value: 'today', label: 'Today', long: 'today' },
  { value: '24h', label: '24 h', long: 'the last 24 hours' },
  { value: '7d', label: '7 days', long: 'the last 7 days' },
  { value: '30d', label: '30 days', long: 'the last 30 days' },
]

export type DischargeMode = 'Home' | 'Admitted' | 'Transferred'

/** Planned stage times. A time later than the encounter's `asOf` has not happened yet and must not be shown. */
export interface StageTimes {
  triagedAt: number; treatmentAt: number; observationAt: number | null; endAt: number
  /** When the urgent-review and escalation flags came on, if they are on. */
  reviewDueAt: number | null; escalatedAt: number | null
}

export type ZoneName = 'Resus' | 'Acute' | 'Minor' | 'Observation'

/** One simulated emergency encounter. Names are fictional; clinical fields come from the synthetic dataset. */
export interface Encounter {
  id: string
  name: string
  age: number
  gender: string
  arrivedAt: number
  complaint: string
  priority: Severity
  status: PatientStatus
  zone: ZoneName | null
  doctor: string | null
  /** Short text describing a suspicious vital sign, if any. */
  flag: string | null
  waitedMin: number
  urgentReview: boolean
  escalated: boolean
  escalationNote: string | null
  /** Index of the dataset row this simulated patient was built from. */
  tpl: number
  outcome: DischargeMode
  times: StageTimes
  /** The simulated moment this picture of the patient was taken. */
  asOf: number
}

export interface Zone { name: ZoneName; total: number; occupied: number }

export interface LiveCounts { waiting: number; treatment: number; occupied: number }

export interface Snapshot {
  now: number
  /** Newest first. */
  encounters: Encounter[]
  zones: Zone[]
  /** Live counts one hour earlier, used for trend hints. */
  earlier: LiveCounts
  /** Who was on record one hour earlier, for trends that depend on priority. */
  earlierEncounters: Encounter[]
}

export type AlertType = 'escalation' | 'critical' | 'review' | 'vitals'

export interface AlertItem {
  key: string
  type: AlertType
  patientId: string
  name: string
  title: string
  detail: string
  priority: Severity
  at: number
  encounter: Encounter
}
