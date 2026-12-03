import { useCallback, useMemo, useState, type ReactNode } from 'react'
import { demoNow } from '@/data/mock/demo-clock'
import { CURRENT_STAFF } from '@/data/mock/issues'
import type { EventAction, IssueEvent, Overrides, PatientIssue } from '@/lib/verification'
import type { VerificationStatus } from '@/lib/validation'
import { VerificationContext } from './verification-context'

/** Holds staff verification actions in memory so the demo can show the workflow. Nothing is stored anywhere. */
export function VerificationProvider({ children }: { children: ReactNode }) {
  const [overrides, setOverrides] = useState<Overrides>({})
  const [actions, setActions] = useState(0)

  const apply = useCallback((issue: PatientIssue, status: VerificationStatus, action: EventAction, extra: Partial<IssueEvent>, corrected: number | null) => {
    const at = demoNow()
    const event: IssueEvent = { id: `${issue.key}:${at}`, at, staff: CURRENT_STAFF, action, ...extra }
    setOverrides((o) => ({ ...o, [issue.key]: { status, corrected, seeded: o[issue.key]?.seeded ?? issue.history.length, events: [...(o[issue.key]?.events ?? []), event] } }))
    setActions((n) => n + 1)
  }, [])

  const value = useMemo(() => ({
    overrides, actions, staff: CURRENT_STAFF,
    verify: (i: PatientIssue, note?: string) => apply(i, 'verified', 'verified', { note: note || 'Confirmed as entered.', to: i.original }, null),
    review: (i: PatientIssue, note: string) => apply(i, 'reviewed', 'reviewed', { note }, null),
    edit: (i: PatientIssue, v: number, reason: string) => apply(i, 'corrected', 'corrected', { note: reason, from: i.original, to: v }, v),
  }), [overrides, actions, apply])

  return <VerificationContext.Provider value={value}>{children}</VerificationContext.Provider>
}
