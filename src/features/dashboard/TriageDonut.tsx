import { Cell, Pie, PieChart, Tooltip } from 'recharts'
import { MeasuredChart } from '@/components/ui/MeasuredChart'
import { Card, CardHeader, SeverityMark } from '@/components/ui'
import { chart } from '@/design/chart'
import type { PriorityFilter } from '@/data/mock'
import { cn } from '@/lib/cn'
import type { Severity } from '@/types/triage'

interface Props {
  data: { priority: Severity; count: number; share: number }[]
  /** Arrivals in the range that have no priority, so they are not in the chart. */
  none: number
  rangeLabel: string
  priority: PriorityFilter
  onPriority: (p: PriorityFilter) => void
}

export function TriageDonut({ data, none, rangeLabel, priority, onPriority }: Props) {
  const total = data.reduce((a, d) => a + d.count, 0)
  const summary = data.map((d) => `${d.priority} ${d.count}`).join(', ')
  return (
    <Card className="flex h-full flex-col">
      <CardHeader title="Triage distribution" description={`Priority mix of patients who arrived ${rangeLabel}.`} />
      <div className="relative mx-auto h-chart-sm w-full max-w-64" role="img" aria-label={`Triage distribution: ${summary}. Total ${total}.`}>
        <MeasuredChart reveal={{ id: 'triage-donut', kind: 'sweep' }}>
          <PieChart accessibilityLayer={false}>
            <Pie rootTabIndex={-1} data={data} dataKey="count" nameKey="priority" innerRadius="68%" outerRadius="100%" paddingAngle={total ? 3 : 0} cornerRadius={8} stroke="none" startAngle={90} endAngle={-270} isAnimationActive={false}>
              {data.map((d) => <Cell key={d.priority} fill={chart.severity[d.priority]} fillOpacity={priority === 'all' || priority === d.priority ? 1 : 0.25} />)}
            </Pie>
            <Tooltip separator=": " contentStyle={chart.tooltip} itemStyle={{ color: 'var(--ink)' }} />
          </PieChart>
        </MeasuredChart>
        <div className="pointer-events-none absolute inset-0 grid place-items-center text-center">
          <div>
            <p className="num text-value text-ink">{total}</p>
            <p className="mt-1 text-footnote text-muted">patients</p>
          </div>
        </div>
      </div>
      <ul className="mt-5 flex flex-col gap-1">
        {data.map((d) => {
          const on = priority === d.priority
          return (
            <li key={d.priority}>
              <button
                type="button"
                aria-pressed={on}
                onClick={() => onPriority(on ? 'all' : d.priority)}
                className={cn('flex min-h-11 w-full items-center gap-3 rounded-md px-3 text-left transition-colors hover:bg-sunken', on && 'bg-sunken')}
              >
                <SeverityMark level={d.priority} />
                <span className="flex-1 text-callout font-semibold text-ink">{d.priority}</span>
                <span className="num text-callout text-ink">{d.count}</span>
                <span className="num w-12 text-right text-footnote text-muted">{Math.round(d.share * 100)}%</span>
              </button>
            </li>
          )
        })}
      </ul>
      {none > 0 && <p className="mt-3 text-footnote text-muted">Not shown: <span className="num">{none}</span> discharged {none === 1 ? 'patient' : 'patients'} with no priority recorded.</p>}
      <p className="mt-3 text-footnote text-muted">Selecting a priority here works like the priority control at the top.</p>
    </Card>
  )
}
