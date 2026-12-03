import { createContext } from 'react'
import type { AlertOverrides } from '@/data/mock/alerts-center'

export interface AlertsValue {
  overrides: AlertOverrides
  acknowledge: (id: string) => void
  resolve: (id: string, note: string) => void
  actions: number
}
export const AlertsContext = createContext<AlertsValue | null>(null)
