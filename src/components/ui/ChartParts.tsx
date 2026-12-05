import type { ReactNode } from 'react'
import { chart } from '@/design/chart'
import { SEVERITIES, type Severity } from '@/types/triage'
import { SeverityMark } from './SeverityMark'

interface TipItem { name?: string | number; value?: unknown; color?: string }

interface ChartTipProps {
  /** Recharts fills these in. */
  active?: boolean
  label?: string | number
  payload?: readonly TipItem[]
  /** Row order, first to last. Names that are not listed go at the end. */
  order?: readonly string[]
  /** Colour of the small square beside a row. Defaults to the series colour. */
  swatch?: (name: string) => string | undefined
  /** How a value reads, for example "31 min". */
  format?: (value: unknown, name: string) => ReactNode
  /** Drop or reduce rows before they are shown. */
  pick?: (rows: TipItem[]) => TipItem[]
  /** Turns the axis value into the heading, for an axis keyed by position rather than by text. */
  heading?: (label: string | number | undefined) => ReactNode
}

/** Chart tooltip. The text always wears the ink colours; the series colour is only a small square, so a pale
 *  yellow or orange never has to be read as text. */
export function ChartTip({ active, label, payload, order, swatch, format, pick, heading }: ChartTipProps) {
  if (!active || !payload?.length) return null
  let rows = payload.filter((p) => p.value != null)
  if (order) {
    const rank = (n: unknown) => { const i = order.indexOf(String(n)); return i < 0 ? order.length : i }
    rows = [...rows].sort((a, b) => rank(a.name) - rank(b.name))
  }
  if (pick) rows = pick(rows)
  if (!rows.length) return null
  const title = heading ? heading(label) : label
  return (
    <div style={chart.tooltip}>
      {title !== undefined && title !== '' && <p className="mb-1 text-muted">{title}</p>}
      {rows.map((r, i) => {
        const name = String(r.name ?? '')
        return (
          <p key={`${name}-${i}`} className="flex items-center gap-2 py-0.5">
            <span aria-hidden="true" className="size-2 shrink-0 rounded-[3px]" style={{ background: swatch?.(name) ?? r.color }} />
            <span className="text-ink-2">{name}</span>
            <span className="num ml-auto pl-3 font-semibold text-ink">{format ? format(r.value, name) : String(r.value)}</span>
          </p>
        )
      })}
    </div>
  )
}

/** Legend for the four priorities. It uses the same signal-bar mark as the rest of the app, so the key does not
 *  depend on colour. Pass `rows` to add the count and share, like the Overview donut. */
export function PriorityLegend({ rows }: { rows?: { priority: Severity; count: number; share: number }[] }) {
  if (rows) {
    return (
      <ul className="mt-4 grid grid-cols-[repeat(auto-fit,minmax(11rem,1fr))] gap-x-6 gap-y-1">
        {rows.map((r) => (
          <li key={r.priority} className="flex items-center gap-2 py-1 text-footnote">
            <SeverityMark level={r.priority} size="sm" />
            <span className="text-ink-2">{r.priority}</span>
            <span className="num ml-auto font-semibold text-ink">{r.count}</span>
            <span className="num w-9 text-right text-muted">{r.share}%</span>
          </li>
        ))}
      </ul>
    )
  }
  return (
    <ul className="mt-3 flex flex-wrap justify-center gap-x-5 gap-y-1">
      {SEVERITIES.map((p) => (
        <li key={p} className="flex items-center gap-2 text-footnote text-ink-2"><SeverityMark level={p} size="sm" />{p}</li>
      ))}
    </ul>
  )
}
