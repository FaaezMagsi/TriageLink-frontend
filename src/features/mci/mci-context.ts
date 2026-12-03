import { createContext } from 'react'
import type { Incident, LogEntry } from '@/data/mock/mci-sim'

export interface ActivationInput { name: string; location: string; description: string; reason: string; authorizedBy: { name: string; role: string }; confirmedBy: string }
export interface MciValue {
  incident: Incident | null
  /** Simulated minutes since activation. */
  elapsed: number
  staffEvents: LogEntry[]
  activate: (input: ActivationInput) => void
  advance: (minutes: number) => void
  standDown: (note: string) => void
  /** Clear the demo so activation can be tried again. */
  reset: () => void
}
export const MciContext = createContext<MciValue | null>(null)
