import { useContext, useMemo } from 'react'
import { resolveIssues } from '@/data/mock/issues'
import type { Encounter } from '@/data/mock'
import { summarize } from '@/lib/verification'
import { VerificationContext } from './verification-context'

export function useVerification() {
  const v = useContext(VerificationContext)
  if (!v) throw new Error('useVerification must be used inside VerificationProvider')
  return v
}

/** Issues and summary for one patient, with this session's staff actions applied. */
export function usePatientIssues(e: Encounter | undefined) {
  const { overrides } = useVerification()
  return useMemo(() => {
    const issues = e ? resolveIssues(e, overrides) : []
    return { issues, summary: summarize(issues) }
  }, [e, overrides])
}

/** For lists: look up issues and summary for any patient, with this session's staff actions applied. */
export function useSummarizer() {
  const { overrides } = useVerification()
  return useMemo(() => (e: Encounter) => {
    const issues = resolveIssues(e, overrides)
    return { issues, summary: summarize(issues) }
  }, [overrides])
}
