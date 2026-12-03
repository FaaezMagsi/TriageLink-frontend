import { ArrowLeftRight, CircleDashed, CircleHelp, CircleX, Clock3, Eye, PencilLine, ShieldCheck, TriangleAlert, UserRoundCheck, Check, type LucideIcon } from 'lucide-react'
import { cn } from '@/lib/cn'
import { FLAG_STYLE } from '@/lib/severity'
import { CATEGORY_META, STATUS_META, type IssueCategory, type VerificationStatus } from '@/lib/validation'
import { summaryText, type PatientSummary } from '@/lib/verification'
import type { FlagLevel } from '@/types/triage'

const CAT: Record<IssueCategory, { Icon: LucideIcon; level: FlagLevel }> = {
  invalid: { Icon: CircleX, level: 'error' },
  'unit-mismatch': { Icon: ArrowLeftRight, level: 'warn' },
  'needs-verification': { Icon: UserRoundCheck, level: 'info' },
  suspicious: { Icon: TriangleAlert, level: 'warn' },
  missing: { Icon: CircleDashed, level: 'miss' },
}

/** Validation category with an icon, so the meaning never depends on colour alone. */
export function CategoryBadge({ category, className }: { category: IssueCategory; className?: string }) {
  const { Icon, level } = CAT[category]
  return (
    <span className={cn('inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1 text-footnote font-semibold', FLAG_STYLE[level], className)}>
      <Icon className="size-3.5" aria-hidden="true" />{CATEGORY_META[category].label}
    </span>
  )
}

const STATUS_ICON: Record<VerificationStatus, LucideIcon> = { unverified: CircleHelp, pending: Clock3, verified: ShieldCheck, corrected: PencilLine, reviewed: Eye }

/** Verification status of one value: Unverified, Pending review, Verified, Corrected after verification, Reviewed. */
export function VerificationStatusLabel({ status, className }: { status: VerificationStatus; className?: string }) {
  const Icon = STATUS_ICON[status]
  return (
    <span className={cn('inline-flex items-center gap-1.5 whitespace-nowrap text-callout', status === 'unverified' ? 'font-semibold text-ink' : 'font-medium text-ink-2', className)} title={STATUS_META[status].meaning}>
      <Icon className="size-4 shrink-0 text-muted" aria-hidden="true" />{STATUS_META[status].label}
    </span>
  )
}

/** Compact patient-level indicator for lists and the triage queue. */
export function PatientDataFlag({ summary, className }: { summary: PatientSummary; className?: string }) {
  const text = summaryText(summary)
  if (summary.state === 'clean') return <span className={cn('inline-flex items-center gap-1.5 text-callout text-muted', className)}><Check className="size-4" aria-hidden="true" />Clear</span>
  if (summary.state === 'verified' && summary.blocking > 0) return <span className={cn('inline-flex items-center gap-1.5 whitespace-nowrap text-callout text-ink-2', className)} title="Staff reviewed these values but did not confirm them. The priority suggestion stays on hold."><Eye className="size-4 text-muted" aria-hidden="true" />Reviewed, not confirmed</span>
  if (summary.state === 'verified') return <span className={cn('inline-flex items-center gap-1.5 whitespace-nowrap text-callout text-ink-2', className)}><ShieldCheck className="size-4 text-muted" aria-hidden="true" />Verified</span>
  const worst = (Object.keys(CATEGORY_META) as IssueCategory[]).filter((c) => summary.open_by[c] > 0).sort((a, b) => CATEGORY_META[a].rank - CATEGORY_META[b].rank)[0]!
  const kinds = (Object.keys(CATEGORY_META) as IssueCategory[]).filter((c) => summary.open_by[c] > 0).map((c) => `${summary.open_by[c]} ${CATEGORY_META[c].label.toLowerCase()}`).join(', ')
  const { Icon, level } = CAT[worst]
  return (
    <span className={cn('inline-flex items-center gap-2 whitespace-nowrap text-callout font-semibold text-ink', className)} title={kinds} aria-label={`${text}: ${kinds}`}>
      <span className={cn('grid size-6 place-items-center rounded-full', FLAG_STYLE[level])}><Icon className="size-3.5" aria-hidden="true" /></span>
      {text}
    </span>
  )
}
