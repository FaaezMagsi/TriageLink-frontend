import { createContext } from 'react'
import type { MlOverrides } from '@/lib/ml'
import type { Severity } from '@/types/triage'

export interface MlValue {
  overrides: MlOverrides
  staff: string
  /** Produce (or re-produce) the simulated assessment. */
  run: (id: string) => void
  retry: (id: string) => void
  confirm: (id: string, priority: Severity, note?: string) => void
  reassess: (id: string, note: string) => void
  actions: number
}
export const MlContext = createContext<MlValue | null>(null)
