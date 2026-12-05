import { useMemo, useState } from 'react'
import { Bar, BarChart, CartesianGrid, Cell, Line, LineChart, Pie, PieChart, Tooltip, XAxis, YAxis } from 'recharts'
import { MeasuredChart, type ChartReveal } from '@/components/ui/MeasuredChart'
import { ChartTip, PriorityLegend } from '@/components/ui/ChartParts'
import { CapacityList } from './CapacityList'
import { BarChart3, Download, FileText, Printer } from 'lucide-react'
import { Page } from '@/components/layout/PageContainer'
import { Button, Card, CardHeader, Dropdown, DropdownItem, EmptyState, Field, Input, PageHeader, SegmentedControl, SimulatedBadge, StatTile } from '@/components/ui'
import { useDemoData } from '@/data/mock'
import { analytics, fromInput, GRAINS, startOfDay, toCsv, toInput, type Grain } from '@/data/mock/analytics'
import { useVerification } from '@/features/verification/useVerification'
import { chart } from '@/design/chart'
import { SEVERITIES, type Severity } from '@/types/triage'

const DAY = 86_400_000
const PRESETS = ['Today', '7 days', '30 days', 'Custom'] as const
type Preset = (typeof PRESETS)[number]
const tip = { cursor: { fill: 'var(--sunken)' } }
const sevColor = (n: string) => chart.severity[n as Severity]

/** One chart, plus its figures as a hidden table so screen readers get the numbers, not only a drawing. */
function Figure({ id, kind, label, head, rows, children }: { id: string; kind: ChartReveal['kind']; label: string; head: string[]; rows: (string | number | null)[][]; children: React.ReactElement }) {
  return (
    <>
      <div role="group" aria-label={label} className="h-chart w-full min-w-0"><MeasuredChart reveal={{ id: `analytics-${id}`, kind }}>{children}</MeasuredChart></div>
      <div className="sr-only">
        <table>
          <caption>{label}</caption>
          <thead><tr>{head.map((h) => <th key={h} scope="col">{h}</th>)}</tr></thead>
          <tbody>{rows.map((r, i) => <tr key={i}><th scope="row">{r[0]}</th>{r.slice(1).map((c, j) => <td key={j}>{c ?? 'no data'}</td>)}</tr>)}</tbody>
        </table>
      </div>
    </>
  )
}

interface SegmentProps { x: number; y: number; width: number; height: number; fill: string; payload: Record<string, number>; level: Severity }

/** One piece of a stacked bar. A piece with something under it is lifted 2 px so the pieces never touch, and only
 *  the top piece gets rounded corners (the data end). The lowest piece stays on the axis. */
function Segment({ x, y, width, height, fill, payload, level }: SegmentProps) {
  if (!(height > 0)) return null
  const i = SEVERITIES.indexOf(level)
  const hasBelow = SEVERITIES.slice(0, i).some((s) => (payload?.[s] ?? 0) > 0)
  const hasAbove = SEVERITIES.slice(i + 1).some((s) => (payload?.[s] ?? 0) > 0)
  const h = Math.max(height - (hasBelow ? 2 : 0), 1)
  const r = hasAbove ? 0 : Math.min(4, width / 2, h)
  return <path d={`M${x},${y + r}a${r},${r} 0 0 1 ${r},${-r}h${width - 2 * r}a${r},${r} 0 0 1 ${r},${r}v${h - r}h${-width}z`} fill={fill} />
}

function download(name: string, text: string, type: string) {
  const url = URL.createObjectURL(new Blob([text], { type }))
  const a = document.createElement('a'); a.href = url; a.download = name; a.click(); URL.revokeObjectURL(url)
}

export function AnalyticsPage() {
  const { snapshot } = useDemoData()
  const { overrides } = useVerification()
  const now = snapshot.now
  const earliest = useMemo(() => startOfDay(snapshot.encounters.reduce((m, e) => Math.min(m, e.arrivedAt), now)), [snapshot, now])
  const [preset, setPreset] = useState<Preset>('7 days')
  const [grain, setGrain] = useState<Grain>('Daily')
  const [from, setFrom] = useState(toInput(now - 6 * DAY))
  const [to, setTo] = useState(toInput(now))
  const [exported, setExported] = useState('')

  const today = startOfDay(now)
  const [start, end] = preset === 'Today' ? [today, now + 1] : preset === '7 days' ? [today - 6 * DAY, now + 1] : preset === '30 days' ? [earliest, now + 1] : [fromInput(from), fromInput(to) + DAY]
  const invalid = preset === 'Custom' && (!from || !to || fromInput(from) > fromInput(to))
  const a = useMemo(() => analytics(snapshot, start, end, grain, overrides), [snapshot, start, end, grain, overrides])
  const rangeLabel = preset === 'Custom' ? `${from} to ${to}` : preset
  const empty = a.total === 0 || invalid
  const monthlyThin = grain === 'Monthly' && a.trend.length < 2

  return (
    <Page>
      <PageHeader title="Analytics & Reports" description="Activity, waiting times and data quality for the selected dates. Every figure is calculated from simulated patients." badge={<SimulatedBadge />}
        actions={
          <Dropdown trigger={({ props }) => <Button variant="secondary" leftIcon={<Download className="size-4" aria-hidden="true" />} {...props} disabled={empty}>Export</Button>}>
            <DropdownItem icon={<FileText className="size-4" />} onSelect={() => { download(`triagelink-analytics-${toInput(now)}.csv`, toCsv(a, rangeLabel), 'text/csv'); setExported('CSV file downloaded (simulated data).') }}>Download CSV</DropdownItem>
            <DropdownItem icon={<Printer className="size-4" />} onSelect={() => { setExported('Print dialog opened. Choose "Save as PDF" to keep a copy.'); setTimeout(() => window.print(), 50) }}>Print or save as PDF</DropdownItem>
          </Dropdown>} />

      <Card>
        <div className="flex flex-wrap items-end gap-x-6 gap-y-4">
          <div><p className="mb-2 text-footnote font-medium text-muted" id="range-l">Date range</p><SegmentedControl label="Date range" options={PRESETS} value={preset} onChange={setPreset} /></div>
          {preset === 'Custom' && (
            <div className="flex flex-wrap gap-4">
              <Field label="From">{(p) => <Input {...p} type="date" min={toInput(earliest)} max={toInput(now)} value={from} onChange={(e) => setFrom(e.target.value)} />}</Field>
              <Field label="To" error={invalid ? 'Choose an end date on or after the start date' : undefined}>{(p) => <Input {...p} type="date" min={toInput(earliest)} max={toInput(now)} value={to} onChange={(e) => setTo(e.target.value)} />}</Field>
            </div>
          )}
          <div><p className="mb-2 text-footnote font-medium text-muted">Trend view</p><SegmentedControl label="Trend view" options={GRAINS} value={grain} onChange={setGrain} /></div>
        </div>
        <p className="mt-3 text-footnote text-muted">The demo holds {Math.round((now - earliest) / DAY)} days of simulated history, so monthly views show at most two calendar months.</p>
        <p className="sr-only" role="status">{exported}</p>
        {exported && <p className="mt-2 text-footnote font-medium text-ink-2">{exported}</p>}
      </Card>

      {empty ? (
        <div><EmptyState icon={<BarChart3 className="size-6" />} title={invalid ? 'Check the dates' : 'No patients in this date range'} description={invalid ? 'The start date must be on or before the end date.' : 'Try a longer range. Nothing has been registered in these dates in the simulated data.'} /></div>
      ) : (
        <>
          <section aria-label="Key figures" className="grid grid-cols-2 gap-tiles md:grid-cols-3 2xl:grid-cols-6">
            <StatTile label="Total registrations" value={a.total} />
            <StatTile label="Average waiting time" value={a.avgWait ?? 'No data'} unit={a.avgWait === null ? undefined : 'min'} hint="Arrival to treatment start" />
            <StatTile label="Average triage time" value={a.avgTriage ?? 'No data'} unit={a.avgTriage === null ? undefined : 'min'} hint="Arrival to triage done" />
            <StatTile label="Critical patients" value={a.critical} />
            <StatTile label="Escalations" value={a.escalations} />
            <StatTile label="Data-quality rate" value={a.quality.rate === null ? 'No data' : `${a.quality.rate}%`} hint={a.quality.flagged ? `${a.quality.confirmed} of ${a.quality.flagged} flagged values checked` : 'No flagged values'} />
          </section>

          <div className="grid grid-cols-1 gap-section lg:grid-cols-2">
            <Card className="min-w-0 lg:col-span-2">
              <CardHeader title={`${grain} registrations by priority`} description={monthlyThin ? 'Only one calendar month is in this range, so there is a single bar.' : 'Tap, hover or focus a bar to see the counts.'} action={<SimulatedBadge />} />
              <Figure id="trend" kind="rise" label={`${grain} registrations by priority`} head={['Period', ...SEVERITIES, 'Total']} rows={a.trend.map((t) => [t.label, t.Low, t.Moderate, t.High, t.Critical, t.total])}>
                <BarChart data={a.trend} margin={{ left: -16, right: 8, top: 8 }}>
                  <CartesianGrid stroke={chart.grid} vertical={false} />
                  <XAxis dataKey="label" tick={chart.tick} stroke={chart.axis} interval="equidistantPreserveStart" minTickGap={16} />
                  <YAxis tick={chart.tick} stroke={chart.axis} allowDecimals={false} />
                  <Tooltip {...tip} content={<ChartTip order={SEVERITIES} swatch={sevColor} />} />
                  {SEVERITIES.map((s) => <Bar key={s} dataKey={s} stackId="p" fill={chart.severity[s]} isAnimationActive={false} shape={(p: unknown) => <Segment {...(p as SegmentProps)} level={s} />} />)}
                </BarChart>
              </Figure>
              <PriorityLegend />
            </Card>
            <Card className="min-w-0">
              <CardHeader title="Average waiting time trend" description="Minutes, by period." action={<SimulatedBadge />} />
              <Figure id="wait" kind="draw" label="Average waiting time trend, minutes" head={['Period', 'Average wait (min)']} rows={a.trend.map((t) => [t.label, t.avgWait])}>
                <LineChart data={a.trend} margin={{ left: -16, right: 8, top: 8 }}>
                  <CartesianGrid stroke={chart.grid} vertical={false} />
                  <XAxis dataKey="label" tick={chart.tick} stroke={chart.axis} interval="equidistantPreserveStart" minTickGap={16} padding={{ left: 14, right: 14 }} />
                  <YAxis tick={chart.tick} stroke={chart.axis} />
                  <Tooltip {...tip} content={<ChartTip format={(v) => `${v} min`} />} />
                  <Line type="monotone" dataKey="avgWait" name="Average wait" stroke={chart.primary} strokeWidth={2} dot={a.trend.length < 12} isAnimationActive={false} />
                </LineChart>
              </Figure>
            </Card>
            <Card className="min-w-0">
              <CardHeader title="Priority distribution" description="Share of registrations." action={<SimulatedBadge />} />
              <Figure id="priority" kind="sweep" label="Priority distribution" head={['Priority', 'Registrations', 'Share (%)']} rows={a.priority.map((p) => [p.priority, p.count, p.share])}>
                <PieChart>
                  <Pie data={a.priority.filter((p) => p.count > 0)} dataKey="count" nameKey="priority" innerRadius={55} outerRadius={90} isAnimationActive={false} stroke="var(--surface)">
                    {a.priority.filter((p) => p.count > 0).map((p) => <Cell key={p.priority} fill={chart.severity[p.priority]} />)}
                  </Pie>
                  <Tooltip {...tip} content={<ChartTip swatch={sevColor} format={(v, n) => `${v} (${a.priority.find((p) => p.priority === n)?.share}%)`} />} />
                </PieChart>
              </Figure>
              <PriorityLegend rows={a.priority} />
            </Card>
            <Card className="min-w-0">
              <CardHeader title="Arrival mode" description="How patients arrived. Assigned for the demo; the dataset has no arrival mode." action={<SimulatedBadge />} />
              <Figure id="modes" kind="across" label="Arrival mode" head={['Mode', 'Patients']} rows={a.modes.map((m) => [m.mode, m.count])}>
                <BarChart data={a.modes} layout="vertical" margin={{ left: 24, right: 16, top: 8 }}>
                  <CartesianGrid stroke={chart.grid} horizontal={false} />
                  <XAxis type="number" tick={chart.tick} stroke={chart.axis} allowDecimals={false} />
                  <YAxis type="category" dataKey="mode" tick={chart.tick} stroke={chart.axis} width={110} />
                  <Tooltip {...tip} content={<ChartTip />} />
                  <Bar dataKey="count" name="Patients" fill={chart.primary} radius={[0, 6, 6, 0]} isAnimationActive={false} />
                </BarChart>
              </Figure>
            </Card>
            <Card className="min-w-0">
              <CardHeader title="Patient status" description="Current status of patients registered in this range." action={<SimulatedBadge />} />
              <Figure id="status" kind="rise" label="Patient status" head={['Status', 'Patients']} rows={a.status.map((r) => [r.status, r.count])}>
                <BarChart data={a.status} margin={{ left: -16, right: 8, top: 8 }}>
                  <CartesianGrid stroke={chart.grid} vertical={false} />
                  <XAxis dataKey="status" tick={chart.tick} stroke={chart.axis} interval={0} />
                  <YAxis tick={chart.tick} stroke={chart.axis} allowDecimals={false} />
                  <Tooltip {...tip} content={<ChartTip />} />
                  <Bar dataKey="count" name="Patients" fill={chart.secondary} radius={[6, 6, 0, 0]} isAnimationActive={false} />
                </BarChart>
              </Figure>
            </Card>
            <Card className="min-w-0">
              <CardHeader title="Department capacity" description="Rooms in use right now, by zone." action={<SimulatedBadge />} />
              <CapacityList zones={a.capacity} />
              <p className="mt-4 text-footnote text-muted">Capacity is a live snapshot and does not change with the date range.</p>
            </Card>
          </div>
        </>
      )}
      <p className="text-footnote text-muted">Waiting and triage times are measured in the simulation and are not hospital statistics.</p>
    </Page>
  )
}
