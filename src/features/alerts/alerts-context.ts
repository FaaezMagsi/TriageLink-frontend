import { createContext } from 'react'
import type { AlertOverrides, CenterAlert } from '@/data/mock/alerts-center'

export interface AlertsValue {
  overrides: AlertOverrides
  acknowledge: (alert: CenterAlert) => void
  resolve: (alert: CenterAlert, note: string) => void
  /** Takes back an acknowledgement made a moment ago. */
  undoAcknowledge: (alert: CenterAlert) => void
  actions: number
}
export const AlertsContext = createContext<AlertsValue | null>(null)
