import { useState } from 'react'
import { usePatientSheet } from '@/features/patients/quick-view/context'
import { ChevronRight, CircleCheck } from 'lucide-react'
import { Card, CardHeader, Notice } from '@/components/ui'
import { LivePriority } from '@/features/patients/PatientPriority'
import { useDemoData, type AlertSummary } from '@/data/mock'
import { SEVERITY_STYLE } from '@/lib/severity'
import { formatRelative } from '@/lib/time'
import { cn } from '@/lib/cn'

const SHOWN = 3

/** Who needs attention now, most urgent first.
 *  Rows stay calm: a thin priority bar on the left edge marks each one, and only the single most urgent patient breathes. */
export function NeedsAttention({ summary }: { summary: AlertSummary }) {
  const { peek } = usePatientSheet()
  const { snapshot } = useDemoData()
  const [all, setAll] = useState(false)
  const list = summary.items
  const visible = all ? list : list.slice(0, SHOWN)
  const summaryLine = `${list.length} ${list.length === 1 ? 'patient' : 'patients'}, most urgent first.`
  return (
    <Card className="h-full">
      <CardHeader title="Needs attention" description={list.length ? summaryLine : 'Nothing urgent right now.'} />
      {list.length === 0 ? (
        <Notice icon={CircleCheck} iconClassName="text-low" className="text-muted">No active alerts for this view.</Notice>
      ) : (
        <ul className="-mx-2 flex flex-col">
          {visible.map((a) => (
            <li key={a.key} data-hero-row={a.patientId} className="border-t border-line first:border-t-0">
              <button
                type="button"
                aria-haspopup="dialog"
                onClick={() => peek(a.patientId)}
                className="group relative flex w-full items-center gap-4 rounded-md py-3.5 pl-4 pr-2 text-left transition-colors hover:bg-sunken"
              >
                <span aria-hidden="true" className={cn('absolute inset-y-3 left-0 w-[3px] rounded-full', SEVERITY_STYLE[a.priority].dot)} />
                <span className="flex min-w-0 flex-1 flex-col gap-1 sm:flex-row sm:items-center sm:gap-4">
                  <span className="flex items-center justify-between gap-3 sm:contents">
                    <span className="min-w-0 sm:w-28 sm:shrink-0 max-sm:*:flex-row max-sm:*:flex-wrap max-sm:*:items-center max-sm:*:gap-x-2"><LivePriority e={a.encounter} hero="source" /></span>
                    <span className="num whitespace-nowrap text-footnote text-muted sm:hidden">{formatRelative(snapshot.now, a.at)}</span>
                  </span>
                  <span className="min-w-0 flex-1">
                    <span data-hero="name" className="block w-fit max-w-full break-words text-callout font-semibold text-ink">{a.name}</span>
                    <span className="block break-words text-footnote text-muted">{a.detail} · {a.title}</span>
                  </span>
                </span>
                <span className="num hidden shrink-0 whitespace-nowrap text-footnote text-muted sm:block">{formatRelative(snapshot.now, a.at)}</span>
                <ChevronRight className="size-4 shrink-0 text-faint transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}
      {list.length > SHOWN && (
        <button type="button" onClick={() => setAll((a) => !a)} className="-ml-2 mt-3 rounded-md px-2 py-2 pointer-coarse:min-h-11 text-callout font-semibold text-accent-ink hover:bg-sunken">
          {all ? 'Show fewer' : `Show all ${list.length}`}
        </button>
      )}
    </Card>
  )
}
