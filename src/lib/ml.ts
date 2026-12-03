import type { Severity } from '@/types/triage'

export const SAFETY_DISCLAIMER = 'Machine-learning output is decision support only. Final triage priority and clinical decisions must be confirmed by authorized healthcare professionals.'

/** Honest description of what is connected. No trained model exists yet, so every result is simulated. */
export const MODEL_INFO = {
  version: 'SIMULATED-DEMO-0',
  kind: 'Simulated output',
  note: 'No trained model is connected. Results on this screen are produced by a demo generator so the workflow can be reviewed. They are not predictions and must not be used for care.',
} as const

export type MlState = 'pending' | 'completed' | 'insufficient' | 'unverified' | 'low-confidence' | 'unavailable' | 'review-required'

export const ML_STATE_META: Record<MlState, { label: string; meaning: string; hasResult: boolean }> = {
  pending: { label: 'Pending', meaning: 'No assessment has been produced yet.', hasResult: false },
  completed: { label: 'Completed', meaning: 'A clinician reviewed the result and confirmed a priority.', hasResult: true },
  insufficient: { label: 'Insufficient data', meaning: 'Too many inputs are missing to produce a result.', hasResult: false },
  unverified: { label: 'Unverified input', meaning: 'At least one input is unconfirmed, so no result is produced.', hasResult: false },
  'low-confidence': { label: 'Low confidence', meaning: 'A result exists but the model signalled low certainty. Review it with extra care.', hasResult: true },
  unavailable: { label: 'Service unavailable', meaning: 'The assessment service could not be reached. Triage continues without it.', hasResult: false },
  'review-required': { label: 'Clinician review required', meaning: 'A result exists and is waiting for a clinician to confirm a priority.', hasResult: true },
}

export interface Factor { id: string; label: string; detail: string; direction: 'above' | 'below' }

export interface MlAssessment {
  state: MlState
  /** ML predicted category. Never the same thing as the clinician-confirmed priority. */
  predicted: Severity | null
  assessedAt: number | null
  modelVersion: string
  simulated: true
  reason: string
  factors: Factor[]
  /** Inputs that are unconfirmed (from the data-quality layer). */
  blocking: number
  /** Number of the 8 vital signs with no value. */
  missingVitals: number
  reassessRequested: boolean
}

export interface ClinicianDecision { priority: Severity; by: string; at: number; note?: string }
export type MlAction = 'run' | 'retry' | 'confirm' | 'reassess'
export interface MlEvent { id: string; at: number; staff: string; action: MlAction; priority?: Severity; note?: string }
export interface MlOverride { ranAt?: number; retried?: boolean; decision?: ClinicianDecision; reassessAt?: number; events: MlEvent[] }
export type MlOverrides = Record<string, MlOverride>

/** Everything one patient screen needs: the ML result, the clinician's decision, and the events so far. */
export interface TriageView {
  ml: MlAssessment
  decision: ClinicianDecision | null
  events: MlEvent[]
  /** True when the clinician-confirmed priority differs from the ML category. */
  differs: boolean
}

