import { TriangleAlert } from 'lucide-react'
import { SeverityBadge } from '@/components/ui'
import type { Encounter } from '@/data/mock'
import { isActive } from '@/data/mock/selectors'
import { useTriage } from '@/features/ml/useMl'
import { cn } from '@/lib/cn'
import { HELD_PRIORITY } from '@/features/triage-queue/queue'
import type { TriageView } from '@/lib/ml'

type View = Pick<TriageView, 'decision' | 'ml' | 'differs'>

/** A priority never appears without saying who or what it came from. */
type Shape = { size?: 'lg'; inline?: boolean
  /** Which end of the shared page transition the badge is: the list row it leaves from, or the record header it lands in. */
  hero?: 'source' | 'target' }

export function PatientPriority({ view, active, size, hero, inline }: Shape & { view: View; active: boolean }) {
  const { decision, ml, differs } = view
  const level = decision?.priority ?? ml.predicted
  // Short lines, so table rows stay compact.
  const source = decision ? ['Confirmed', ...(differs ? ['Differs from ML'] : [])] : level ? ['Simulated ML', 'Not confirmed'] : active ? ['Not confirmed'] : []
  return (
    <span className={cn('flex gap-y-0.5', inline ? 'flex-wrap items-center gap-x-2' : 'flex-col items-start')}>
      {level ? <span data-hero={hero === 'source' ? 'priority' : undefined} data-hero-target={hero === 'target' ? 'priority' : undefined} className="inline-flex"><SeverityBadge level={level} size={size} /></span>
        : active ? <span className="whitespace-nowrap text-callout font-semibold text-ink">Held at {HELD_PRIORITY}</span>
        : <span className="text-callout text-muted">None recorded</span>}
      {source.map((line) => <span key={line} className="whitespace-nowrap text-footnote text-muted">{line}</span>)}
    </span>
  )
}

/** The same, for a list that only holds the patient. */
export function LivePriority({ e, ...shape }: Shape & { e: Encounter }) {
  const view = useTriage(e)!
  return <PatientPriority view={view} active={isActive(e)} {...shape} />
}

/** Age as the table and the cards both show it: a value waiting for verification is marked in both. */
export function PatientAge({ age, flagged }: { age: number | null; flagged: boolean }) {
  return <>{age ?? '–'}{flagged && <TriangleAlert role="img" className="ml-1 inline size-4 align-text-bottom text-mod" aria-label="Age needs verification" />}</>
}
