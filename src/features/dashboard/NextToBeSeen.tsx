import { Link } from 'react-router-dom'
import { ChevronRight } from 'lucide-react'
import { Card, CardHeader, SeverityBadge, StatusLabel } from '@/components/ui'
import { isActive, useDemoData, type PriorityFilter } from '@/data/mock'
import { PRIORITY_RANK } from '@/lib/severity'
import { formatRelative } from '@/lib/time'
import { ROUTES } from '@/app/routes'

/** The next five people waiting for a clinician: highest priority first, then longest wait. Always "right now". */
export function NextToBeSeen({ priority }: { priority: PriorityFilter }) {
  const { snapshot } = useDemoData()
  const next = snapshot.encounters
    .filter((e) => isActive(e) && (e.status === 'Waiting' || e.status === 'In assessment') && (priority === 'all' || e.priority === priority))
    .sort((a, b) => PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority] || a.arrivedAt - b.arrivedAt)
    .slice(0, 5)
  return (
    <Card padding="lg" className="h-full">
      <CardHeader title="Next to be seen" description="Highest priority first, then longest wait." action={<Link to={ROUTES.triageQueue.path} className="inline-flex min-h-9 items-center whitespace-nowrap rounded-md text-callout font-semibold text-accent-ink hover:underline">Open queue</Link>} />
      {next.length === 0 ? <p className="rounded-md bg-sunken px-4 py-4 text-callout text-muted">Nobody is waiting for this view.</p> : (
        <ul className="-mx-2 flex flex-col">
          {next.map((e) => (
            <li key={e.id} data-hero-row={e.id} className="border-t border-separator first:border-t-0">
              <Link to={ROUTES.patientDetails.path.replace(':id', encodeURIComponent(e.id))} className="group flex items-center gap-4 rounded-md px-2 py-3.5 transition-colors hover:bg-sunken">
                <span data-hero="priority" className="inline-flex w-24 shrink-0"><SeverityBadge level={e.priority} /></span>
                <span className="min-w-0 flex-1">
                  <span data-hero="name" className="block w-fit max-w-full truncate text-callout font-semibold text-ink">{e.name}</span>
                  <span className="block truncate text-footnote text-muted">{e.complaint} · arrived {formatRelative(snapshot.now, e.arrivedAt)}</span>
                </span>
                <span className="hidden shrink-0 sm:block"><StatusLabel status={e.status} /></span>
                <ChevronRight className="size-4 shrink-0 text-faint transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}
