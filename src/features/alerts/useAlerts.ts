import { useContext, useMemo } from 'react'
import { deriveAlerts } from '@/data/mock/alerts-center'
import { useDemoData } from '@/data/mock'
import { useVerification } from '@/features/verification/useVerification'
import { useTriageResolver } from '@/features/ml/useMl'
import { usePriorityOf } from '@/features/patients/usePriorityOf'
import { AlertsContext } from './alerts-context'

export function useAlertActions() {
  const v = useContext(AlertsContext)
  if (!v) throw new Error('useAlertActions must be used inside AlertsProvider')
  return v
}

export function useAlertCenter() {
  const { snapshot } = useDemoData()
  const { overrides: vo } = useVerification()
  const { overrides: ao } = useAlertActions()
  const triage = useTriageResolver()
  const priorityOf = usePriorityOf()
  return useMemo(() => deriveAlerts(snapshot, vo, ao, triage, priorityOf), [snapshot, vo, ao, triage, priorityOf])
}
