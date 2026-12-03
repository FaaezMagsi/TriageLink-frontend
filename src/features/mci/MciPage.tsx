import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, Tooltip, XAxis, YAxis } from 'recharts'
import { MeasuredChart } from '@/components/ui/MeasuredChart'
import { Activity, FastForward, OctagonAlert, Power, RotateCcw, ShieldCheck } from 'lucide-react'
import { Page } from '@/components/layout/PageContainer'
import { Button, Card, CardHeader, Field, Modal, PageHeader, PrimaryButton, SimulatedBadge, Textarea } from '@/components/ui'
import { useDemoData } from '@/data/mock'
import { mciLog, mciState } from '@/data/mock/mci-sim'
import { SEVERITIES } from '@/types/triage'
import { SEVERITY_STYLE } from '@/lib/severity'
import { chart } from '@/design/chart'
import { formatClock, formatDay } from '@/lib/time'
import { cn } from '@/lib/cn'
import { ActivationModal } from './ActivationModal'
import { useMci } from './useMci'

const Tag = () => <SimulatedBadge />
const STAGE = [['awaiting', 'Awaiting assessment'], ['treatment', 'In treatment'], ['observation', 'In observation'], ['done', 'Discharged or moved']] as const
const tip = { contentStyle: chart.tooltip, cursor: { fill: 'var(--sunken)' } }
const ch = (h: number, children: React.ReactElement) => <div className="h-[240px] w-full min-w-0" style={{ minHeight: h }}><MeasuredChart>{children}</MeasuredChart></div>

function Tile({ label, value, sub, sev }: { label: string; value: number | string; sub?: string; sev?: (typeof SEVERITIES)[number] }) {
  return (
    <div className={cn('min-w-0 rounded-xl p-4', sev ? SEVERITY_STYLE[sev].tint : 'bg-sunken')}>
      <p className={cn('text-footnote font-medium', sev ? SEVERITY_STYLE[sev].text : 'text-muted')}>{label}</p>
      <p className="num mt-1 text-title1 text-ink">{value}</p>
      {sub && <p className="text-footnote text-muted">{sub}</p>}
    </div>
  )
}

function Bar2({ label, used, total }: { label: string; used: number; total: number }) {
  const pct = Math.min(100, Math.round((used / total) * 100))
  return (
    <li>
      <div className="flex items-baseline justify-between gap-3 text-callout"><span className="min-w-0 text-ink">{label}</span><span className="num shrink-0 text-ink-2">{used} / {total}</span></div>
      <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-sunken" role="progressbar" aria-label={label} aria-valuenow={used} aria-valuemin={0} aria-valuemax={total}><div className={cn('h-full rounded-full transition-[width] duration-700 ease-[var(--ease-ios)]', pct >= 100 ? 'bg-crit-dot' : pct >= 80 ? 'bg-high-dot' : 'bg-ink-2')} style={{ width: `${pct}%` }} /></div>
    </li>
  )
}

function StandDown({ open, onClose, onConfirm }: { open: boolean; onClose: () => void; onConfirm: (n: string) => void }) {
  const [note, setNote] = useState('')
  const [tried, setTried] = useState(false)
  return (
    <Modal open={open} onClose={onClose} title="Stand down MCI" description="This ends the exercise. The log is kept until you reset the demo."
      footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><PrimaryButton onClick={() => { setTried(true); if (note.trim().length >= 5) { onConfirm(note.trim()); setNote(''); setTried(false); onClose() } }}>Stand down</PrimaryButton></>}>
      <Field label="Reason for standing down" error={tried && note.trim().length < 5 ? 'Add a short reason' : undefined}>{(p) => <Textarea {...p} rows={3} value={note} onChange={(e) => setNote(e.target.value)} />}</Field>
    </Modal>
  )
}

export function MciPage() {
  const { snapshot } = useDemoData()
  const { incident, elapsed, staffEvents, activate, advance, standDown, reset } = useMci()
  const [open, setOpen] = useState(false)
  const [down, setDown] = useState(false)
  const st = useMemo(() => mciState(snapshot, elapsed), [snapshot, elapsed])
  const log = useMemo(() => (incident ? mciLog(incident, elapsed, staffEvents, snapshot) : []), [incident, elapsed, staffEvents, snapshot])
  const active = incident?.status === 'active'
  const bedsFree = st.zones.reduce((a, z) => a + z.free, 0)

  return (
    <Page>
      <PageHeader title="MCI Management" description="Command view for a large incident. Activation is a deliberate, recorded decision made by an authorised person."
        badge={<Tag />}
        actions={!incident
          ? <PrimaryButton leftIcon={<Power className="size-4" aria-hidden="true" />} onClick={() => setOpen(true)}>Begin MCI activation</PrimaryButton>
          : <div className="flex flex-wrap gap-2">
              {active && <Button variant="secondary" leftIcon={<FastForward className="size-4" aria-hidden="true" />} onClick={() => advance(10)} disabled={elapsed >= 120}>Advance 10 min</Button>}
              {active && <Button variant="secondary" onClick={() => setDown(true)}>Stand down</Button>}
              {!active && <Button variant="secondary" leftIcon={<RotateCcw className="size-4" aria-hidden="true" />} onClick={reset}>Reset demo</Button>}
            </div>} />

      <Card>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex min-w-0 items-start gap-4">
            <span className={cn('grid size-12 shrink-0 place-items-center rounded-full', active ? 'bg-crit-tint text-crit-text' : 'bg-sunken text-ink-2')}>{active ? <OctagonAlert className="size-6" aria-hidden="true" /> : <ShieldCheck className="size-6" aria-hidden="true" />}</span>
            <div className="min-w-0">
              <p className="text-footnote font-semibold uppercase tracking-wide text-muted">MCI status</p>
              <p className="text-title2 text-ink" data-testid="mci-status">{!incident ? 'Not active' : active ? 'ACTIVE' : 'Stood down'}</p>
              {incident ? <p className="mt-1 break-words text-callout text-ink-2"><span className="font-semibold text-ink">{incident.name}</span>, {incident.location}</p> : <p className="mt-1 text-callout text-ink-2">The department is running normal operations. MCI mode is never switched on automatically.</p>}
            </div>
          </div>
          {incident && (
            <dl className="grid grid-cols-1 gap-x-8 gap-y-2 text-footnote sm:grid-cols-2">
              <div><dt className="text-muted">Activated</dt><dd className="font-medium text-ink">{formatDay(incident.activatedAt)}, {formatClock(incident.activatedAt)}</dd></div>
              <div><dt className="text-muted">Simulated time since activation</dt><dd className="num font-medium text-ink">{elapsed} min</dd></div>
              <div><dt className="text-muted">Authorised by</dt><dd className="font-medium text-ink">{incident.authorizedBy.name}</dd></div>
              <div><dt className="text-muted">Activated by</dt><dd className="font-medium text-ink">{incident.confirmedBy}</dd></div>
            </dl>
          )}
        </div>
        {incident && <p className="mt-4 text-callout text-ink-2">{incident.description} <span className="text-muted">Reason: {incident.reason}.</span></p>}
        {incident?.status === 'stood-down' && <p className="mt-2 text-callout text-ink-2">Stood down: {incident.stoodDownNote}</p>}
      </Card>

      {!incident ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader title="Before activation" description="What happens when an authorised person starts MCI mode in this demo." />
            <ul className="mt-4 list-disc space-y-2 pl-5 text-callout text-ink-2">
              <li>You enter the incident name, location, description and reason.</li>
              <li>You choose the person who authorised it.</li>
              <li>You review a summary and confirm twice (a checkbox and a typed word).</li>
              <li>The activation is recorded with your name and the time.</li>
              <li>Forty fictional casualties then arrive over about 90 simulated minutes.</li>
            </ul>
          </Card>
          <Card>
            <CardHeader title="Current capacity" description="Normal operations, before any incident." action={<Tag />} />
            <ul className="mt-4 space-y-4">{st.zones.map((z) => <Bar2 key={z.zone} label={z.zone} used={z.baseline} total={z.total} />)}</ul>
            <p className="mt-4 text-footnote text-muted">{bedsFree} of {st.rooms.total} rooms free. Standby resources would be: 8 ventilators, 3 surgical teams (illustrative).</p>
          </Card>
        </div>
      ) : (
        <>
          <section aria-label="Incident overview" className="grid grid-cols-2 gap-4 md:grid-cols-4 lg:grid-cols-6">
            <Tile label="Total affected" value={st.total} sub="of 40 expected" />
            {SEVERITIES.map((s) => <Tile key={s} label={s} value={st.byPriority[s]} sev={s} />)}
            <Tile label="Awaiting assessment" value={st.awaiting} />
          </section>
          <section aria-label="Resources" className="grid grid-cols-2 gap-4 md:grid-cols-4">
            <Tile label="Rooms free" value={bedsFree} sub={`of ${st.rooms.total}`} />
            <Tile label="Overflow patients" value={st.rooms.overflow} sub="in zones that are full" />
            {st.resources.slice(0, 2).map((r) => <Tile key={r.name} label={`${r.name} free`} value={r.total - r.used} sub={`of ${r.total}`} />)}
          </section>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <Card className="min-w-0">
              <CardHeader title="Severity distribution" description="Casualties arrived so far, by priority." action={<Tag />} />
              {st.total === 0 ? <p className="mt-6 text-callout text-muted">No casualties yet. Advance the clock to start arrivals.</p> :
                ch(240, <PieChart><Pie data={SEVERITIES.map((s) => ({ name: s, value: st.byPriority[s] })).filter((d) => d.value > 0)} dataKey="value" nameKey="name" innerRadius={50} outerRadius={85} isAnimationActive={false} stroke="var(--surface)">{SEVERITIES.filter((s) => st.byPriority[s] > 0).map((s) => <Cell key={s} fill={chart.severity[s]} />)}</Pie><Tooltip {...tip} /><Legend /></PieChart>)}
            </Card>
            <Card className="min-w-0">
              <CardHeader title="Arrival timeline" description="Arrivals in each 10-minute window and the running total." action={<Tag />} />
              {ch(240, <AreaChart data={st.timeline} margin={{ left: -16, right: 8, top: 8 }}><CartesianGrid stroke={chart.grid} vertical={false} /><XAxis dataKey="label" tick={chart.tick} stroke={chart.axis} /><YAxis tick={chart.tick} stroke={chart.axis} allowDecimals={false} /><Tooltip {...tip} /><Legend /><Area type="monotone" dataKey="cumulative" name="Total arrived" stroke={chart.primary} fill={chart.primary} fillOpacity={0.15} isAnimationActive={false} /><Area type="monotone" dataKey="arrivals" name="Per 10 min" stroke={chart.secondary} fill={chart.secondary} fillOpacity={0.15} isAnimationActive={false} /></AreaChart>)}
            </Card>
            <Card className="min-w-0">
              <CardHeader title="Department capacity" description="Rooms in use by zone: normal patients plus incident patients." action={<Tag />} />
              {ch(240, <BarChart data={st.zones} margin={{ left: -16, right: 8, top: 8 }}><CartesianGrid stroke={chart.grid} vertical={false} /><XAxis dataKey="zone" tick={chart.tick} stroke={chart.axis} /><YAxis tick={chart.tick} stroke={chart.axis} allowDecimals={false} /><Tooltip {...tip} /><Legend /><Bar dataKey="baseline" name="Normal patients" stackId="a" fill={chart.secondary} isAnimationActive={false} /><Bar dataKey="mci" name="Incident patients" stackId="a" fill={chart.primary} isAnimationActive={false} /><Bar dataKey="free" name="Free" stackId="a" fill="var(--sunken)" isAnimationActive={false} /></BarChart>)}
              {st.rooms.overflow > 0 && <p className="mt-2 text-footnote font-medium text-ink">{st.rooms.overflow} {st.rooms.overflow === 1 ? 'patient is' : 'patients are'} over room capacity and need overflow space.</p>}
            </Card>
            <Card className="min-w-0">
              <CardHeader title="Resource utilisation" description="Specialist resources and room use." action={<Tag />} />
              <ul className="mt-4 space-y-4">
                <Bar2 label="Treatment rooms" used={st.rooms.used} total={st.rooms.total} />
                {st.resources.map((r) => <Bar2 key={r.name} label={r.name} used={r.used} total={r.total} />)}
              </ul>
              <p className="mt-4 text-footnote text-muted">Resource totals are illustrative, not real hospital stock.</p>
            </Card>
            <Card className="min-w-0">
              <CardHeader title="Patient workflow status" description="Where the incident patients are now." action={<Tag />} />
              <ul className="mt-4 space-y-3">{STAGE.map(([k, l]) => <Bar2 key={k} label={l} used={st.stages[k]} total={Math.max(1, st.total)} />)}</ul>
            </Card>
            <Card className="min-w-0">
              <CardHeader title="Incident activity log" description="Newest first. Staff actions and simulated milestones." action={<Tag />} />
              <ol className="mt-4 max-h-[300px] space-y-3 overflow-y-auto pr-1" aria-label="Incident activity log">
                {log.map((e) => (
                  <li key={e.id} className="flex gap-3 text-callout">
                    <Activity className="mt-0.5 size-4 shrink-0 text-muted" aria-hidden="true" />
                    <div className="min-w-0"><p className="break-words text-ink">{e.text}</p><p className="text-footnote text-muted">{formatClock(e.at)} · {e.source === 'staff' ? 'Staff action' : 'Simulated'}</p></div>
                  </li>
                ))}
              </ol>
            </Card>
          </div>
          <p className="text-footnote text-muted">All figures on this page come from a fictional exercise. See <Link to="/" className="underline">the overview</Link> for normal operations.</p>
        </>
      )}

      <ActivationModal open={open} onClose={() => setOpen(false)} onActivate={activate} />
      <StandDown open={down} onClose={() => setDown(false)} onConfirm={standDown} />
    </Page>
  )
}
