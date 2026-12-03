import { createContext } from 'react'
import type { Snapshot } from './types'

export interface DemoDataValue {
  snapshot: Snapshot
  /** How far the demo clock is ahead of real time, in milliseconds. `snapshot.now` already includes it. */
  ahead: number
  refreshing: boolean
  refresh: () => void
  /** Moves the demo clock forward. Time never runs backwards. */
  advanceClock: (ms: number) => void
}

export const DemoDataContext = createContext<DemoDataValue | null>(null)
