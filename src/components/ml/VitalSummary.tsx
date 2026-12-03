import { TriangleAlert } from 'lucide-react'
import { cn } from '@/lib/cn'
import type { Entered } from '@/lib/validation'
import { isOpen } from '@/lib/validation'
import type { PatientIssue } from '@/lib/verification'

/** Compact vitals for queues. A value with an open flag is marked, never hidden or fixed.
 *  `columns` puts them in a fixed two-column grid, so table rows line up and keep one height. */
export function VitalSummary({ entered, issues, columns }: { entered: Entered; issues: PatientIssue[]; columns?: boolean }) {
  const open = new Set(issues.filter((i) => isOpen(i.status)).map((i) => i.field))
  const v = entered.vitals
  const n = (x: number | null) => (x == null ? '–' : String(x))
  const parts: [string, string, boolean][] = [
    ['HR', n(v.Heart_Rate_bpm), open.has('Heart_Rate_bpm')],
    ['BP', `${n(v.Systolic_BP_mmHg)}/${n(v.Diastolic_BP_mmHg)}`, open.has('Systolic_BP_mmHg') || open.has('Diastolic_BP_mmHg')],
    ['SpO₂', v.SpO2_percent == null ? '–' : `${v.SpO2_percent}%`, open.has('SpO2_percent')],
    ['RR', n(v.Respiratory_Rate_per_min), open.has('Respiratory_Rate_per_min')],
    ['T', v.Temperature_C == null ? '–' : `${v.Temperature_C}°`, open.has('Temperature_C')],
  ]
  return (
    <span className={cn('num gap-x-3 gap-y-0.5 text-callout text-ink', columns ? 'inline-grid grid-cols-[auto_auto] justify-start gap-x-2 text-footnote min-[1400px]:gap-x-3 min-[1400px]:text-callout' : 'inline-flex flex-wrap')}>
      {parts.map(([k, val, flag]) => <span key={k} className="whitespace-nowrap"><span className="text-muted">{k} </span>{val}{flag && <TriangleAlert className="ml-1 inline size-3.5 text-mod" aria-label={`${k} unverified`} />}</span>)}
    </span>
  )
}
