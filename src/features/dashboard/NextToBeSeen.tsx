import { ChevronRight } from 'lucide-react'
import { Card, CardHeader, StatusLabel, Notice, TextLink } from '@/components/ui'
import { LivePriority } from '@/features/patients/PatientPriority'
import { usePatientSheet } from '@/features/patients/quick-view/context'
import { usePriorityOf } from '@/features/patients/usePriorityOf'
import { isActive, useDemoData, type PriorityFilter } from '@/data/mock'
import { PRIORITY_RANK } from '@/lib/severity'
import { formatRelative } from '@/lib/time'
import { ROUTES } from '@/app/routes'

/** The next five people waiting for a clinician: highest priority first, then longest wait. Always "right now". */
export function NextToBeSeen({ priority }: { priority: PriorityFilter }) {
  const { snapshot } = useDemoData()
  const priorityOf = usePriorityOf()
  const { peek } = usePatientSheet()
  // Everyone here is active, so each has a priority: confirmed, simulated ML, or held.
  const next = snapshot.encounters
    .filter((e) => isActive(e) && (e.status === 'Waiting' || e.status === 'In assessment') && (priority === 'all' || priorityOf(e) === priority))
    .sort((a, b) => PRIORITY_RANK[priorityOf(a)!] - PRIORITY_RANK[priorityOf(b)!] || a.arrivedAt - b.arrivedAt)
    .slice(0, 5)
  return (
    <Card className="h-full">
      <CardHeader title="Next to be seen" description="Highest priority first, then longest wait." action={<TextLink to={ROUTES.triageQueue.path} variant="action">Open queue</TextLink>} />
      {next.length === 0 ? <Notice className="text-muted">Nobody is waiting for this view.</Notice> : (
        <ul className="-mx-2 flex flex-col">
          {next.map((e) => (
            <li key={e.id} data-hero-row={e.id} className="border-t border-line first:border-t-0">
              <button type="button" aria-haspopup="dialog" onClick={() => peek(e.id)} className="group flex w-full items-center gap-4 rounded-md px-2 py-3.5 text-left transition-colors hover:bg-sunken">
                <span className="flex min-w-0 flex-1 flex-col gap-1 sm:flex-row sm:items-center sm:gap-4">
                <span className="shrink-0 sm:w-28 max-sm:*:flex-row max-sm:*:flex-wrap max-sm:*:items-center max-sm:*:gap-x-2"><LivePriority e={e} hero="source" /></span>
                <span className="min-w-0 flex-1">
                  <span data-hero="name" className="block w-fit max-w-full break-words text-callout font-semibold text-ink">{e.name}</span>
                  <span className="block break-words text-footnote text-muted">{e.complaint} · arrived {formatRelative(snapshot.now, e.arrivedAt)}</span>
                </span>
                </span>
                <span className="hidden shrink-0 sm:block"><StatusLabel status={e.status} /></span>
                <ChevronRight className="size-4 shrink-0 text-faint transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}
