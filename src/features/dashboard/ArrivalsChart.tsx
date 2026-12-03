import { Area, AreaChart, CartesianGrid, Tooltip, XAxis, YAxis } from 'recharts'
import { MeasuredChart } from '@/components/ui/MeasuredChart'
import { Card, CardHeader } from '@/components/ui'
import { chart } from '@/design/chart'
import type { ArrivalPoint, PriorityFilter } from '@/data/mock'

interface Props {
  data: ArrivalPoint[]
  rangeLabel: string
  priority: PriorityFilter
  daily: boolean
  stats: { arrived: number; discharged: number; inTreatment: number }
}

export function ArrivalsChart({ data, rangeLabel, priority, daily, stats }: Props) {
  const sum = data.reduce((a, d) => a + d.total, 0)
  return (
    <Card padding="lg" className="flex h-full flex-col">
      <CardHeader
        title="Patient arrivals"
        description={`${sum} ${priority === 'all' ? '' : priority.toLowerCase() + '-priority '}arrivals ${rangeLabel}, per ${daily ? 'day' : 'hour'}.`}
      />
      <div className="h-64 flex-1" role="img" aria-label={`Patient arrivals per ${daily ? 'day' : 'hour'}, ${sum} in total`}>
        <MeasuredChart reveal={{ id: 'arrivals', kind: 'draw' }}>
          <AreaChart accessibilityLayer={false} data={data} margin={{ top: 8, right: 8, bottom: 0, left: -16 }}>
            <defs>
              <linearGradient id="arrivalsFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--chart-1)" stopOpacity={0.24} />
                <stop offset="100%" stopColor="var(--chart-1)" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} stroke={chart.grid} />
            <XAxis dataKey="label" tick={chart.tick} tickLine={false} axisLine={false} minTickGap={daily ? 24 : 32} />
            <YAxis tick={chart.tick} tickLine={false} axisLine={false} allowDecimals={false} width={40} />
            <Tooltip separator=": " contentStyle={chart.tooltip} cursor={{ stroke: 'var(--line-strong)' }} labelStyle={{ color: 'var(--muted)', marginBottom: 4 }} />
            <Area type="monotone" dataKey="total" name="Arrivals" stroke="var(--chart-1)" strokeWidth={2.5} fill="url(#arrivalsFill)" dot={false} activeDot={{ r: 5 }} isAnimationActive={false} />
          </AreaChart>
        </MeasuredChart>
      </div>
      {/* The same figures as text, for screen readers: the drawing alone only announces the total. */}
      <div className="sr-only">
        <table>
          <caption>Patient arrivals per {daily ? 'day' : 'hour'}</caption>
          <thead><tr><th scope="col">{daily ? 'Day' : 'Hour'}</th><th scope="col">Arrivals</th></tr></thead>
          <tbody>{data.map((d, i) => <tr key={i}><th scope="row">{d.label}</th><td>{d.total}</td></tr>)}</tbody>
        </table>
      </div>
      <dl className="mt-5 grid grid-cols-3 gap-4 border-t border-line pt-5">
        {[['Arrived', stats.arrived], ['In treatment now', stats.inTreatment], ['Discharged', stats.discharged]].map(([l, v]) => (
          <div key={l}><dt className="text-footnote text-muted">{l}</dt><dd className="num text-title3 text-ink">{v}</dd></div>
        ))}
      </dl>
    </Card>
  )
}
