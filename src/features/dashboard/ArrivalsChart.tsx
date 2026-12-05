import { Area, AreaChart, CartesianGrid, Tooltip, XAxis, YAxis } from 'recharts'
import { MeasuredChart } from '@/components/ui/MeasuredChart'
import { Card, CardHeader } from '@/components/ui'
import { ChartTip } from '@/components/ui/ChartParts'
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
  // A finger has no hover, and a tap's mouse-over is cancelled again straight away, so on touch screens the tooltip opens on tap and stays.
  const touch = typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches
  const sum = data.reduce((a, d) => a + d.total, 0)
  // The last bucket is the hour (or day) that is still going on, so it is drawn dashed instead of as a fall in arrivals.
  // The first and last hour of a 24-hour range carry the same clock label (04:00 yesterday and 04:00 today), so the
  // axis is keyed by position and only draws the label; otherwise the tooltip finds the wrong one of the two.
  const last = data.length - 1
  const series = data.map((d, i) => ({ i, label: d.label, done: i < last ? d.total : null, soFar: i >= last - 1 ? d.total : null }))
  return (
    <Card className="flex h-full flex-col">
      <CardHeader
        title="Patient arrivals"
        description={`${sum} ${priority === 'all' ? '' : priority.toLowerCase() + '-priority '}arrivals ${rangeLabel}, per ${daily ? 'day' : 'hour'}.`}
      />
      <div className="h-chart min-h-chart flex-1" role="img" aria-label={`Patient arrivals per ${daily ? 'day' : 'hour'}, ${sum} in total`}>
        <MeasuredChart reveal={{ id: 'arrivals', kind: 'draw' }}>
          <AreaChart accessibilityLayer={false} data={series} margin={{ top: 8, right: 8, bottom: 0, left: -16 }}>
            <defs>
              <linearGradient id="arrivalsFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--chart-1)" stopOpacity={0.24} />
                <stop offset="100%" stopColor="var(--chart-1)" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} stroke={chart.grid} />
            <XAxis dataKey="i" tickFormatter={(i) => data[i]?.label ?? ''} tick={chart.tick} tickLine={false} axisLine={false} minTickGap={daily ? 24 : 32} />
            <YAxis tick={chart.tick} tickLine={false} axisLine={false} allowDecimals={false} width={40} />
            <Tooltip trigger={touch ? 'click' : 'hover'} cursor={{ stroke: 'var(--line-strong)' }} content={<ChartTip heading={(i) => data[Number(i)]?.label} pick={(rows) => rows.slice(0, 1)} />} />
            <Area type="monotone" dataKey="done" name="Arrivals" stroke="var(--chart-1)" strokeWidth={2.5} fill="url(#arrivalsFill)" dot={false} activeDot={{ r: 5 }} isAnimationActive={false} />
            <Area type="monotone" dataKey="soFar" name={`Arrivals this ${daily ? 'day' : 'hour'}, so far`} stroke="var(--chart-1)" strokeWidth={2.5} strokeDasharray="5 5" fill="none" dot={false} activeDot={{ r: 5 }} isAnimationActive={false} />
          </AreaChart>
        </MeasuredChart>
      </div>
      {/* The same figures as text, for screen readers: the drawing alone only announces the total. */}
      <div className="sr-only">
        <table>
          <caption>Patient arrivals per {daily ? 'day' : 'hour'}</caption>
          <thead><tr><th scope="col">{daily ? 'Day' : 'Hour'}</th><th scope="col">Arrivals</th></tr></thead>
          <tbody>{data.map((d, i) => <tr key={i}><th scope="row">{d.label}</th><td>{d.total}{i === last && ' so far'}</td></tr>)}</tbody>
        </table>
      </div>
      <p className="mt-2 text-footnote text-muted">The dashed part is this {daily ? 'day' : 'hour'}, still going.</p>
      <dl className="mt-5 grid grid-cols-3 gap-4 border-t border-line pt-5">
        {[['Arrived', stats.arrived], ['In treatment now', stats.inTreatment], ['Discharged', stats.discharged]].map(([l, v]) => (
          <div key={l}><dt className="text-footnote text-muted">{l}</dt><dd className="num mt-0.5 text-title2 text-ink">{v}</dd></div>
        ))}
      </dl>
    </Card>
  )
}
