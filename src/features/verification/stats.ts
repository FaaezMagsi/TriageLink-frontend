import { resolveIssues } from '@/data/mock/issues'
import { inRange, type Encounter, type RangeKey, type Snapshot } from '@/data/mock'
import { CATEGORIES, type IssueCategory } from '@/lib/validation'
import { isOpen } from '@/lib/validation'
import { summarize, type Overrides, type PatientIssue, type PatientSummary } from '@/lib/verification'

export interface QualityRow { encounter: Encounter; issues: PatientIssue[]; summary: PatientSummary }
export interface QualityStats {
  total: number
  requiring: number
  verified: number
  pending: number
  corrected: number
  /** Open issues (not yet resolved) by category, and all flagged values by category. */
  open: Record<IssueCategory, number>
  flagged: Record<IssueCategory, number>
  rows: QualityRow[]
}

/** Counts for the data-quality dashboard. One pass over the records in range. */
export function qualityStats(s: Snapshot, range: RangeKey, overrides: Overrides): QualityStats {
  const zero = () => Object.fromEntries(CATEGORIES.map((c) => [c, 0])) as Record<IssueCategory, number>
  const st: QualityStats = { total: 0, requiring: 0, verified: 0, pending: 0, corrected: 0, open: zero(), flagged: zero(), rows: [] }
  for (const e of inRange(s, range)) {
    st.total++
    const issues = resolveIssues(e, overrides)
    if (issues.length === 0) continue
    const summary = summarize(issues)
    for (const i of issues) {
      st.flagged[i.category]++
      if (isOpen(i.status)) st.open[i.category]++
      if (i.status === 'corrected') st.corrected++
    }
    if (summary.state === 'requires') st.requiring++
    if (summary.state === 'verified') st.verified++
    if (summary.pending > 0) st.pending++
    st.rows.push({ encounter: e, issues, summary })
  }
  return st
}
