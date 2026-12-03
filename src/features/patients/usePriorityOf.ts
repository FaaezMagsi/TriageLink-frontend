import { useMemo } from 'react'
import { useTriageResolver } from '@/features/ml/useMl'
import { createPriorityOf } from './list-priority'

/** Every screen asks this for a patient's priority, so they all give the same answer. */
export function usePriorityOf() {
  const resolve = useTriageResolver()
  return useMemo(() => createPriorityOf(resolve), [resolve])
}
