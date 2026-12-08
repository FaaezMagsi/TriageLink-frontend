import { createContext, useContext } from 'react'

export interface PatientSheet {
  /** A quick look at one patient, without leaving the screen. */
  peek: (id: string) => void
  /** Set or change the clinical priority, without leaving the screen. */
  confirmPriority: (id: string) => void
}

export const PatientSheetContext = createContext<PatientSheet | null>(null)

export function usePatientSheet() {
  const v = useContext(PatientSheetContext)
  if (!v) throw new Error('usePatientSheet must be used inside PatientSheetProvider')
  return v
}
