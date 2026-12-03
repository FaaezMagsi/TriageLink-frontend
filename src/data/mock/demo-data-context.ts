import { createContext } from 'react'
import type { Snapshot } from './types'

export interface DemoDataValue {
  snapshot: Snapshot
  /** Wall-clock time of the last simulated refresh. */
  updatedAt: number
  refreshing: boolean
  refresh: () => void
}

export const DemoDataContext = createContext<DemoDataValue | null>(null)
