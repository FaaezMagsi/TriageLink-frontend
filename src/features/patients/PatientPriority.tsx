import { TriangleAlert } from 'lucide-react'
import { SeverityBadge } from '@/components/ui'
import { HELD_PRIORITY } from '@/features/triage-queue/queue'
import type { TriageView } from '@/lib/ml'

type View = Pick<TriageView, 'decision' | 'ml' | 'differs'>

/** A priority never appears without saying who or what it came from. */
export function PatientPriority({ view, active, size, hero }: { view: View; active: boolean; size?: 'lg'
  /** Which end of the shared page transition the badge is: the list row it leaves from, or the record header it lands in. */
  hero?: 'source' | 'target' }) {
  const { decision, ml, differs } = view
  const level = decision?.priority ?? ml.predicted
  // Short lines, so table rows stay compact.
  const source = decision ? ['Confirmed', ...(differs ? ['Differs from ML'] : [])] : level ? ['Simulated ML', 'Not confirmed'] : active ? ['Not confirmed'] : []
  return (
    <span className="flex flex-col items-start gap-0.5">
      {level ? <span data-hero={hero === 'source' ? 'priority' : undefined} data-hero-target={hero === 'target' ? 'priority' : undefined} className="inline-flex"><SeverityBadge level={level} size={size} /></span>
        : active ? <span className="whitespace-nowrap text-callout font-semibold text-ink">Held at {HELD_PRIORITY}</span>
        : <span className="text-callout text-muted">None recorded</span>}
      {source.map((line) => <span key={line} className="whitespace-nowrap text-footnote text-muted">{line}</span>)}
    </span>
  )
}

/** Age as the table and the cards both show it: a value waiting for verification is marked in both. */
export function PatientAge({ age, flagged }: { age: number | null; flagged: boolean }) {
  return <>{age ?? '–'}{flagged && <TriangleAlert role="img" className="ml-1 inline size-4 align-text-bottom text-mod" aria-label="Age needs verification" />}</>
}
