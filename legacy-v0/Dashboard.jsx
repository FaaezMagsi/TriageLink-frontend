import { useMemo, useState } from 'react'
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { ChevronDown, AlertTriangle, Ambulance, Footprints, Share2, CircleHelp } from 'lucide-react'
import data from '../data.json'
import { LEVELS, LEVEL_VAR, LEVEL_STYLE, VITALS } from '../lib/triage'
import PriorityBadge from './PriorityBadge'
import VitalChip from './VitalChip'

const ARR = { Ambulance, 'Walk-in': Footprints, Referred: Share2, Other: CircleHelp }
const waitOf = (id) => (id.split('').reduce((a, c) => a + c.charCodeAt(0), 0) % 85) + 6

function Band({ queue }) {
  const counts = LEVELS.map((l) => queue.filter((p) => p.label === l).length)
  return (
    <section aria-label="Queue by priority" className="grid grid-cols-2 overflow-hidden rounded-2xl border border-line bg-surface md:grid-cols-4">
      {[...LEVELS].reverse().map((l, i) => {
        const c = counts[LEVELS.indexOf(l)]
        return (
          <div key={l} className={`relative px-5 py-4 ${i > 0 ? 'md:border-l md:border-line' : ''} ${i === 2 ? 'border-t border-line md:border-t-0' : ''} ${i === 3 ? 'border-t border-l border-line md:border-t-0' : ''}`}>
            <span className={`absolute inset-x-0 top-0 h-1 ${LEVEL_STYLE[l].bg}`} />
            <div className={`font-display text-4xl font-bold num ${LEVEL_STYLE[l].text}`}>{c}</div>
            <div className="mt-0.5 text-sm font-medium">{l}</div>
            <div className="text-xs text-muted">{LEVEL_STYLE[l].hint}</div>
          </div>
        )
      })}
    </section>
  )
}

function Row({ p, open, toggle }) {
  const Arr = ARR[p.Arrival_Mode] || CircleHelp
  return (
    <>
      <tr onClick={toggle} className="cursor-pointer border-t border-line transition-colors hover:bg-sunken/70">
        <td className="relative py-3 pr-3 pl-5">
          <span className={`absolute inset-y-2 left-0 w-1 rounded-r ${LEVEL_STYLE[p.label].bg}`} />
          <PriorityBadge level={p.label} />
        </td>
        <td className="py-3 pr-3">
          <div className="text-sm font-medium">{p.Chief_Complaint}</div>
          <div className="num text-xs text-muted">{p.Encounter_ID} · {p.Age_Years != null ? `${Math.round(p.Age_Years)} y` : 'age n/a'} · {p.Gender}</div>
        </td>
        <td className="hidden py-3 pr-3 lg:table-cell">
          <div className="flex gap-4">
            {['Heart_Rate_bpm', 'Systolic_BP_mmHg', 'SpO2_percent', 'Temperature_C'].map((k) => <VitalChip key={k} k={k} value={p[k]} age={p.Age_Years} compact />)}
          </div>
        </td>
        <td className="hidden py-3 pr-3 text-sm text-muted sm:table-cell"><span className="inline-flex items-center gap-1.5"><Arr className="size-4" />{p.Arrival_Mode}</span></td>
        <td className="num whitespace-nowrap py-3 pr-3 text-right text-sm">{waitOf(p.Encounter_ID)} min</td>
        <td className="py-3 pr-4 text-muted"><ChevronDown className={`size-4 transition-transform ${open ? 'rotate-180' : ''}`} /></td>
      </tr>
      {open && (
        <tr className="bg-sunken/60">
          <td colSpan={6} className="px-5 py-4">
            <div className="grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-4">
              {VITALS.map((v) => <VitalChip key={v.key} k={v.key} value={p[v.key]} age={p.Age_Years} />)}
            </div>
            <div className="mt-4 grid gap-3 text-sm sm:grid-cols-3">
              <div><div className="text-[11px] text-muted">Medical history</div>{p.Medical_History || 'Not recorded'}</div>
              <div><div className="text-[11px] text-muted">Symptom onset</div><span className="num">{p.Symptom_Onset_Hours != null ? `${p.Symptom_Onset_Hours} h ago` : 'Not recorded'}</span></div>
              <div><div className="text-[11px] text-muted">Dataset label</div>{p.label}</div>
            </div>
          </td>
        </tr>
      )}
    </>
  )
}

const tip = { background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: 12, color: 'var(--ink)', fontSize: 12 }

export default function Dashboard({ queue }) {
  const [open, setOpen] = useState(null)
  const [filter, setFilter] = useState('All')
  const sorted = useMemo(() => {
    const rank = (l) => LEVELS.length - LEVELS.indexOf(l)
    return [...queue].filter((p) => filter === 'All' || p.label === filter).sort((a, b) => rank(b.label) - rank(a.label) || waitOf(b.Encounter_ID) - waitOf(a.Encounter_ID)).reverse()
  }, [queue, filter])
  const hours = data.agg.hours.map((n, h) => ({ h: `${h}`.padStart(2, '0'), n }))
  const mix = LEVELS.map((l, i) => ({ l, n: data.agg.labels[i] }))
  const flags = Object.entries(data.agg.flags).filter(([k]) => k !== 'NONE').slice(0, 6)

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-6 p-5 md:p-8">
      <header>
        <h1 className="font-display text-3xl font-bold tracking-tight">Emergency department queue</h1>
        <p className="mt-1 text-sm text-muted">Sample of {queue.length} waiting patients drawn from the synthetic dataset. Sorted by priority, then longest wait. Vital colours use age-adjusted ranges.</p>
      </header>

      <Band queue={queue} />

      <div className="grid gap-6 xl:grid-cols-[1fr_22rem]">
        <section className="overflow-hidden rounded-2xl border border-line bg-surface">
          <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
            <h2 className="font-display text-lg font-semibold">Waiting patients</h2>
            <div className="flex gap-1 rounded-xl bg-sunken p-1" role="group" aria-label="Filter by priority">
              {['All', ...[...LEVELS].reverse()].map((f) => (
                <button key={f} onClick={() => setFilter(f)} aria-pressed={filter === f}
                  className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${filter === f ? 'bg-surface text-ink shadow-sm' : 'text-muted hover:text-ink'}`}>{f}</button>
              ))}
            </div>
          </div>
          <div className="max-h-[34rem] overflow-auto">
            <table className="w-full text-left">
              <thead className="sticky top-0 z-10 bg-surface text-xs text-muted">
                <tr><th className="py-2 pl-5 font-medium">Priority</th><th className="py-2 font-medium">Patient</th><th className="hidden py-2 font-medium lg:table-cell">Key vitals</th><th className="hidden py-2 font-medium sm:table-cell">Arrived</th><th className="py-2 pr-3 text-right font-medium">Waiting</th><th /></tr>
              </thead>
              <tbody>
                {sorted.map((p) => <Row key={p.Encounter_ID} p={p} open={open === p.Encounter_ID} toggle={() => setOpen(open === p.Encounter_ID ? null : p.Encounter_ID)} />)}
                {sorted.length === 0 && <tr><td colSpan={6} className="px-5 py-10 text-center text-sm text-muted">No patients with this priority. Choose another filter.</td></tr>}
              </tbody>
            </table>
          </div>
        </section>

        <div className="flex flex-col gap-6">
          <section className="rounded-2xl border border-line bg-surface p-5">
            <h2 className="font-display text-lg font-semibold">Arrivals by hour</h2>
            <p className="mb-3 text-xs text-muted">All {data.agg.total.toLocaleString()} dataset encounters</p>
            <div className="h-40" role="img" aria-label="Area chart of arrivals per hour of day">
              <ResponsiveContainer>
                <AreaChart data={hours} margin={{ left: -24, right: 4, top: 4 }}>
                  <defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="var(--brand)" stopOpacity={0.35} /><stop offset="100%" stopColor="var(--brand)" stopOpacity={0} /></linearGradient></defs>
                  <CartesianGrid stroke="var(--line)" vertical={false} />
                  <XAxis dataKey="h" tick={{ fill: 'var(--muted)', fontSize: 11 }} tickLine={false} axisLine={false} interval={3} />
                  <YAxis tick={{ fill: 'var(--muted)', fontSize: 11 }} tickLine={false} axisLine={false} />
                  <Tooltip contentStyle={tip} formatter={(v) => [v, 'Arrivals']} labelFormatter={(h) => `${h}:00`} />
                  <Area type="monotone" dataKey="n" stroke="var(--brand)" strokeWidth={2} fill="url(#g)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </section>

          <section className="rounded-2xl border border-line bg-surface p-5">
            <h2 className="font-display text-lg font-semibold">Priority mix</h2>
            <p className="mb-3 text-xs text-muted">Dataset labels across all encounters</p>
            <div className="h-36" role="img" aria-label="Bar chart of encounters per priority level">
              <ResponsiveContainer>
                <BarChart data={mix} layout="vertical" margin={{ left: 8, right: 16 }}>
                  <XAxis type="number" hide />
                  <YAxis type="category" dataKey="l" tick={{ fill: 'var(--ink)', fontSize: 12 }} tickLine={false} axisLine={false} width={70} />
                  <Tooltip cursor={{ fill: 'var(--sunken)' }} contentStyle={tip} />
                  <Bar dataKey="n" radius={6} barSize={16}>{mix.map((m) => <Cell key={m.l} fill={LEVEL_VAR[m.l]} />)}</Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>

          <section className="rounded-2xl border border-line bg-surface p-5">
            <div className="flex items-center gap-2"><AlertTriangle className="size-4 text-mod" /><h2 className="font-display text-lg font-semibold">Needs verification</h2></div>
            <p className="mb-3 text-xs text-muted">{data.agg.held.toLocaleString()} records are held back. Most common flags:</p>
            <ul className="space-y-1.5">
              {flags.map(([k, n]) => (
                <li key={k} className="flex items-center justify-between text-sm"><code className="text-xs text-muted">{k}</code><span className="num font-medium">{n.toLocaleString()}</span></li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </div>
  )
}
