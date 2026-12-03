import { createContext } from 'react'
import type { Overrides, PatientIssue } from '@/lib/verification'

export interface VerificationValue {
  /** Staff actions taken in this browser session. Cleared on reload: there is no backend. */
  overrides: Overrides
  staff: string
  verify: (issue: PatientIssue, note?: string) => void
  review: (issue: PatientIssue, note: string) => void
  edit: (issue: PatientIssue, value: number, reason: string) => void
  /** Number of actions taken in this session. */
  actions: number
}
export const VerificationContext = createContext<VerificationValue | null>(null)
