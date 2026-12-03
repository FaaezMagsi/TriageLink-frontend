import { useContext } from 'react'
import { DemoDataContext } from './demo-data-context'

export function useDemoData() {
  const v = useContext(DemoDataContext)
  if (!v) throw new Error('useDemoData must be used inside DemoDataProvider')
  return v
}
