import { useContext, useMemo } from 'react'
import { effectiveEntered, resolveIssues } from '@/data/mock/issues'
import { resolveTriage } from '@/data/mock/ml-sim'
import { useDemoData, type Encounter } from '@/data/mock'
import { summarize } from '@/lib/verification'
import { useVerification } from '@/features/verification/useVerification'
import { MlContext } from './ml-context'

export function useMl() {
  const v = useContext(MlContext)
  if (!v) throw new Error('useMl must be used inside MlProvider')
  return v
}

/** Resolver for lists: ML view and data-quality summary for any patient. */
export function useTriageResolver() {
  const { snapshot } = useDemoData()
  const { overrides: vo } = useVerification()
  const { overrides: mo } = useMl()
  return useMemo(() => (e: Encounter) => {
    const issues = resolveIssues(e, vo)
    const summary = summarize(issues)
    const entered = effectiveEntered(e, issues)
    const view = resolveTriage(e, snapshot.now, summary.blocking, entered, mo[e.id])
    return { issues, summary, entered, ...view }
  }, [snapshot.now, vo, mo])
}

export function useTriage(e: Encounter | undefined) {
  const resolve = useTriageResolver()
  return useMemo(() => (e ? resolve(e) : null), [e, resolve])
}
