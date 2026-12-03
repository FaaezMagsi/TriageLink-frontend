import { useMemo, useState } from 'react'
import { Wand2, Plus, RotateCcw, CircleAlert, TriangleAlert, Info } from 'lucide-react'
import data from '../data.json'
import { VITALS, vitalState, normalFor, validate, scorePatient, LEVEL_STYLE, LEVELS } from '../lib/triage'
import PriorityBadge from './PriorityBadge'

const EMPTY = { Age_Years: '', Gender: '', Arrival_Mode: '', Chief_Complaint: '', Medical_History: [], Symptom_Onset_Hours: '',
  Heart_Rate_bpm: '', Systolic_BP_mmHg: '', Diastolic_BP_mmHg: '', Respiratory_Rate_per_min: '', SpO2_percent: '', Temperature_C: '', Pain_Score_0_10: '', GCS_3_15: '' }

const input = 'w-full rounded-xl border border-line bg-surface px-3 py-2.5 text-sm outline-none transition-colors placeholder:text-muted/60 focus:border-brand'
const RING = { ok: 'border-line', warn: 'border-mod', danger: 'border-crit', missing: 'border-line' }

function Field({ label, children, hint }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-muted">{hint}</span>}
    </label>
  )
}

function Group({ title, note, children }) {
  return (
    <fieldset className="rounded-2xl border border-line bg-surface p-5">
      <legend className="px-1 font-display text-lg font-semibold">{title}</legend>
      {note && <p className="-mt-1 mb-4 text-xs text-muted">{note}</p>}
      {children}
    </fieldset>
  )
}

export default function Intake({ addToQueue, examples }) {
  const [f, setF] = useState(EMPTY)
  const [added, setAdded] = useState(false)
  const set = (k, v) => { setAdded(false); setF((s) => ({ ...s, [k]: v })) }
  const toggleHist = (h) => set('Medical_History', f.Medical_History.includes(h) ? f.Medical_History.filter((x) => x !== h) : [...f.Medical_History, h])

  const record = { ...f, Medical_History: f.Medical_History.join('; ') }
  const filled = [f.Chief_Complaint, f.Age_Years, ...VITALS.map((v) => f[v.key])].filter((x) => x !== '').length
  const flags = useMemo(() => validate(f), [f])
  const hasError = flags.some((x) => x.level === 'error')
  const result = useMemo(() => (f.Chief_Complaint ? scorePatient(f) : null), [f])

  const loadExample = () => {
    const p = examples[Math.floor(Math.random() * examples.length)]
    setAdded(false)
    setF({ ...EMPTY, ...Object.fromEntries(Object.entries(p).map(([k, v]) => [k, v ?? ''])), Medical_History: p.Medical_History ? p.Medical_History.split('; ').filter((h) => h !== 'None reported' && h !== 'Not recorded') : [] })
  }
  const submit = () => {
    const s = scorePatient(f)
    addToQueue({ ...record, Encounter_ID: `NEW-${String(Date.now()).slice(-5)}`, label: s.level, Age_Years: f.Age_Years === '' ? null : Number(f.Age_Years) })
    setAdded(true)
  }

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-6 p-5 md:p-8">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight">New patient</h1>
          <p className="mt-1 text-sm text-muted">Enter what you have. Missing vitals are allowed and will be flagged, not blocked.</p>
        </div>
        <div className="flex gap-2">
          <button onClick={loadExample} className="inline-flex items-center gap-2 rounded-xl border border-line bg-surface px-3.5 py-2 text-sm font-medium transition-colors hover:border-brand"><Wand2 className="size-4" />Fill with a dataset example</button>
          <button onClick={() => { setF(EMPTY); setAdded(false) }} className="inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm text-muted transition-colors hover:text-ink"><RotateCcw className="size-4" />Clear</button>
        </div>
      </header>

      <div className="grid items-start gap-6 lg:grid-cols-[1fr_24rem]">
        <form onSubmit={(e) => e.preventDefault()} className="flex flex-col gap-6">
          <Group title="Patient">
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Age (years)"><input className={input} type="number" min="0" max="120" value={f.Age_Years} onChange={(e) => set('Age_Years', e.target.value)} placeholder="e.g. 42" /></Field>
              <Field label="Gender">
                <select className={input} value={f.Gender} onChange={(e) => set('Gender', e.target.value)}>
                  <option value="">Select</option>{['Male', 'Female', 'Other', 'Not Recorded'].map((g) => <option key={g}>{g}</option>)}
                </select>
              </Field>
              <Field label="Arrival mode">
                <select className={input} value={f.Arrival_Mode} onChange={(e) => set('Arrival_Mode', e.target.value)}>
                  <option value="">Select</option>{['Walk-in', 'Ambulance', 'Referred', 'Other'].map((g) => <option key={g}>{g}</option>)}
                </select>
              </Field>
            </div>
          </Group>

          <Group title="Complaint and history">
            <div className="grid gap-4 sm:grid-cols-[1fr_11rem]">
              <Field label="Chief complaint">
                <select className={input} value={f.Chief_Complaint} onChange={(e) => set('Chief_Complaint', e.target.value)}>
                  <option value="">Select a complaint</option>{data.agg.complaint_list.map((c) => <option key={c}>{c}</option>)}
                </select>
              </Field>
              <Field label="Symptoms began (hours ago)"><input className={input} type="number" min="0" step="0.1" value={f.Symptom_Onset_Hours} onChange={(e) => set('Symptom_Onset_Hours', e.target.value)} placeholder="e.g. 6" /></Field>
            </div>
            <div className="mt-4">
              <span className="mb-1.5 block text-sm font-medium">Medical history</span>
              <div className="flex flex-wrap gap-2">
                {data.agg.history_list.filter((h) => h !== 'None reported' && h !== 'Not recorded').map((h) => {
                  const on = f.Medical_History.includes(h)
                  return <button type="button" key={h} aria-pressed={on} onClick={() => toggleHist(h)}
                    className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${on ? 'border-brand bg-brand-soft text-brand' : 'border-line text-muted hover:text-ink'}`}>{h}</button>
                })}
              </div>
            </div>
          </Group>

          <Group title="Vital signs" note="Colour shows how far a value is from the usual range for the age entered.">
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              {VITALS.map((v) => {
                const st = vitalState(v, f[v.key], f.Age_Years)
                return (
                  <Field key={v.key} label={v.label} hint={`Usual ${normalFor(v, f.Age_Years)[0]}–${normalFor(v, f.Age_Years)[1]} ${v.unit}`}>
                    <div className="relative">
                      <input className={`${input} num pr-12 ${RING[st]} ${st === 'danger' ? 'text-crit font-semibold' : st === 'warn' ? 'text-mod font-semibold' : ''}`}
                        type="number" step={v.step || 1} value={f[v.key]} onChange={(e) => set(v.key, e.target.value)} />
                      <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-xs text-muted">{v.unit}</span>
                    </div>
                  </Field>
                )
              })}
            </div>
          </Group>
        </form>

        <aside className="lg:sticky lg:top-6" aria-live="polite">
          <div className="overflow-hidden rounded-2xl border border-line bg-surface">
            {result ? <div className={`h-1.5 ${LEVEL_STYLE[result.level].bg}`} /> : <div className="h-1.5 bg-line" />}
            <div className="p-5">
              <h2 className="font-display text-lg font-semibold">Suggested priority</h2>
              {!result ? (
                <p className="mt-3 text-sm text-muted">Choose a chief complaint and enter vitals. The suggestion updates as you type.</p>
              ) : (
                <>
                  <div className="mt-4 flex items-center justify-between">
                    <PriorityBadge level={result.level} size="lg" />
                    <span className="num text-sm text-muted">Demo score {result.pts}</span>
                  </div>
                  <div className="mt-4 flex gap-1" aria-hidden="true">
                    {LEVELS.map((l) => <span key={l} className={`h-2 flex-1 rounded-full ${l === result.level ? LEVEL_STYLE[l].bg : 'bg-line'}`} />)}
                  </div>
                  <p className="mt-2 text-sm text-muted">{LEVEL_STYLE[result.level].hint}.</p>

                  <h3 className="mt-5 text-sm font-semibold">Why</h3>
                  {result.reasons.length ? (
                    <ul className="mt-2 space-y-1.5">{result.reasons.slice(0, 5).map((r) => <li key={r.why} className="flex gap-2 text-sm"><span className="num w-6 shrink-0 text-muted">+{r.pts}</span>{r.why}</li>)}</ul>
                  ) : <p className="mt-2 text-sm text-muted">Nothing abnormal in the values entered so far.</p>}
                </>
              )}

              {flags.length > 0 && (
                <div className="mt-5 border-t border-line pt-4">
                  <h3 className="text-sm font-semibold">Data checks</h3>
                  <ul className="mt-2 space-y-2">
                    {flags.map((x) => {
                      const I = x.level === 'error' ? CircleAlert : x.level === 'warn' ? TriangleAlert : Info
                      return <li key={x.code} className="flex gap-2 text-sm"><I className={`mt-0.5 size-4 shrink-0 ${x.level === 'error' ? 'text-crit' : 'text-mod'}`} /><span>{x.text}<code className="block text-[11px] text-muted">{x.code}</code></span></li>
                    })}
                  </ul>
                  {hasError && <p className="mt-3 rounded-lg bg-sunken p-2.5 text-xs text-muted">Fix the errors above before adding this patient to the queue.</p>}
                </div>
              )}

              <button disabled={!result || hasError} onClick={submit}
                className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-brand px-4 py-3 text-sm font-semibold text-brand-ink transition-opacity disabled:cursor-not-allowed disabled:opacity-40">
                <Plus className="size-4" />{added ? 'Added. Add another copy' : 'Add to queue'}
              </button>
              <p className="mt-3 text-center text-xs text-muted">{filled} of 10 key fields filled. Demo scoring rule, to be replaced by the trained model.</p>
            </div>
          </div>
        </aside>
      </div>
    </div>
  )
}
