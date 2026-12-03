import { VITALS, vitalState } from '../lib/triage'

const TONE = { ok: 'text-ink', warn: 'text-mod font-semibold', danger: 'text-crit font-bold', missing: 'text-muted' }

export default function VitalChip({ k, value, compact, age }) {
  const v = VITALS.find((x) => x.key === k)
  const st = vitalState(v, value, age)
  return (
    <div className={compact ? 'min-w-[3.2rem]' : ''}>
      <div className="text-[11px] text-muted">{v.label}</div>
      <div className={`num text-sm ${TONE[st]}`}>{st === 'missing' ? 'n/a' : value}<span className="ml-0.5 text-[11px] font-normal text-muted">{st === 'missing' ? '' : v.unit}</span></div>
    </div>
  )
}
