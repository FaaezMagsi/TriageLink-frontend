import { useState } from 'react'
import { History, Pencil, ShieldCheck, Eye } from 'lucide-react'
import { Button } from '@/components/ui'
import { CATEGORY_META, FIELD_BY_KEY } from '@/lib/validation'
import { formatClock, formatDay } from '@/lib/time'
import { currentValue, type EventAction, type PatientIssue } from '@/lib/verification'
import { useVerification } from '@/features/verification/useVerification'
import { CategoryBadge, VerificationStatusLabel } from './badges'
import { IssueActionModal, type IssueAction } from './IssueActionModal'

const when = (at: number) => `${formatDay(at)}, ${formatClock(at)}`
const ACTION_TEXT: Record<EventAction, string> = { detected: 'Flagged', flagged: 'Sent for review', verified: 'Verified', corrected: 'Corrected', reviewed: 'Marked as reviewed' }

export function VerificationHistory({ issue }: { issue: PatientIssue }) {
  const u = issue.unit
  return (
    <ol className="flex flex-col gap-3 border-l-2 border-line pl-4" aria-label={`Verification history for ${issue.label}`}>
      {[...issue.history].reverse().map((h) => (
        <li key={h.id} className="text-footnote">
          <p className="font-semibold text-ink">{ACTION_TEXT[h.action]} <span className="font-normal text-muted">· {when(h.at)} · {h.staff}</span></p>
          {h.action === 'corrected' && <p className="num text-ink-2">{h.from == null ? 'Not recorded' : `${h.from} ${u}`} replaced by {h.to} {u}. Original entry kept.</p>}
          {h.note && <p className="text-muted">{h.note}</p>}
        </li>
      ))}
    </ol>
  )
}

/** One flagged value: what was entered, why it was flagged, who last touched it, and what staff can do. */
export function IssueCard({ issue }: { issue: PatientIssue }) {
  const { verify, edit, review } = useVerification()
  const [modal, setModal] = useState<IssueAction | null>(null)
  const [showHistory, setShowHistory] = useState(false)
  const meta = CATEGORY_META[issue.category]
  const f = FIELD_BY_KEY[issue.field]
  const cur = currentValue(issue)
  const canVerify = meta.canVerifyAsEntered && issue.original != null
  const closed = issue.status === 'verified' || issue.status === 'corrected'

  return (
    <li className="flex flex-col gap-4 py-6 first:pt-0 last:pb-0">
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <div className="min-w-0">
          <p className="text-headline text-ink">{issue.label}</p>
          <p className="num font-mono text-footnote text-muted">{issue.field}</p>
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2"><CategoryBadge category={issue.category} /><VerificationStatusLabel status={issue.status} /></div>
      </div>

      <dl className="grid grid-cols-2 gap-x-6 gap-y-3 text-callout sm:grid-cols-4">
        <div><dt className="text-muted">Original entry</dt><dd className="num mt-0.5 font-semibold text-ink">{issue.original == null ? 'Not recorded' : issue.original}</dd></div>
        <div><dt className="text-muted">Unit</dt><dd className="mt-0.5 font-medium text-ink">{f.unit}</dd></div>
        <div><dt className="text-muted">{issue.status === 'corrected' ? 'Corrected value' : 'Value in use'}</dt><dd className="num mt-0.5 font-semibold text-ink">{issue.status === 'corrected' ? `${cur} ${f.unit}` : closed ? `${cur} ${f.unit}` : 'Unconfirmed'}</dd></div>
        <div><dt className="text-muted">Last update</dt><dd className="mt-0.5 font-medium text-ink">{when(issue.updatedAt)}<span className="block text-footnote font-normal text-muted">{issue.staff}</span></dd></div>
      </dl>
      <p className="text-callout text-ink-2">{issue.explanation}</p>

      <div className="flex flex-wrap items-center gap-3">
        <Button variant="secondary" size="sm" leftIcon={<ShieldCheck className="size-4" />} disabled={!canVerify || closed} onClick={() => verify(issue)}>Verify value</Button>
        <Button variant="secondary" size="sm" leftIcon={<Pencil className="size-4" />} onClick={() => setModal('edit')}>Edit value</Button>
        <Button variant="secondary" size="sm" leftIcon={<Eye className="size-4" />} disabled={issue.status === 'reviewed' || closed} onClick={() => setModal('review')}>Mark as reviewed</Button>
        <Button variant="ghost" size="sm" leftIcon={<History className="size-4" />} aria-expanded={showHistory} onClick={() => setShowHistory((v) => !v)}>History ({issue.history.length})</Button>
      </div>
      {!canVerify && !closed && <p className="text-footnote text-muted">{issue.original == null ? 'There is nothing to verify. Enter a value, or mark as reviewed if it cannot be measured.' : 'This value cannot be confirmed as entered. Edit it, or mark it as reviewed.'}</p>}
      {showHistory && <VerificationHistory issue={issue} />}

      {modal && <IssueActionModal issue={issue} mode={modal} onClose={() => setModal(null)} onEdit={(v, r) => { edit(issue, v, r); setModal(null) }} onReview={(n) => { review(issue, n); setModal(null) }} />}
    </li>
  )
}
