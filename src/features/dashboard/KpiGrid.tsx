import { Link } from 'react-router-dom'
import { ArrowUpRight, BedDouble, Clock3, HeartPulse, TrendingDown, TrendingUp, Minus, type LucideIcon } from 'lucide-react'
import type { Kpi } from '@/data/mock'
import { cn } from '@/lib/cn'
import { AnimatedNumber } from '@/components/ui'

/** Each key figure opens the list behind it: critical patients go to the filtered triage queue (active patients only,
 *  so the numbers match), waiting patients to the filtered patient list, rooms scroll to the room map on this screen. */
const SHOWN: { key: Kpi['key']; Icon: LucideIcon; to: string; hint: string }[] = [
  { key: 'critical', Icon: HeartPulse, to: '/triage-queue?priority=Critical', hint: 'See critical patients' },
  { key: 'waiting', Icon: Clock3, to: '/patients?status=Waiting', hint: 'See who is waiting' },
  { key: 'beds', Icon: BedDouble, to: '#rooms', hint: 'See the room map' },
]

const CARD = 'lift material-card material-key material-hover group relative flex flex-col rounded-xl p-card'
/** Each card's symbol has its own quiet colour. Red is kept for critical patients only. */
const TONE: Record<string, string> = { critical: 'bg-accent-tint text-accent-ink', waiting: 'bg-plum-tint text-plum', beds: 'bg-accent-tint text-accent-ink' }

/** Only the three numbers that decide what to do next. Every card has the same three parts: label, number, trend. */
export function KpiGrid({ kpis }: { kpis: Kpi[] }) {
  return (
    <section aria-label="Key figures" className="grid grid-cols-1 gap-tiles sm:grid-cols-3">
      {SHOWN.map(({ key, Icon, to, hint }) => {
        const k = kpis.find((x) => x.key === key)!
        const Trend = k.trend?.direction === 'up' ? TrendingUp : k.trend?.direction === 'down' ? TrendingDown : Minus
        const crit = key === 'critical' && k.value > 0
        const body = (
          <>
            <div className="flex items-center justify-between gap-3">
              <p className="text-callout font-semibold text-ink-2">{k.label}</p>
              <span className={cn('grid size-11 place-items-center rounded-xl shadow-[inset_0_1px_0_var(--island-edge-top)]', crit ? 'bg-crit-tint text-crit' : TONE[key])}>
                <Icon className="size-5" aria-hidden="true" />
              </span>
            </div>
            <p className="num mt-4 text-metric text-ink"><AnimatedNumber value={k.value} /></p>
            <p className="mt-2 text-callout text-muted">{k.support}</p>
            <p className="mt-auto pr-6 pt-5"><span className="inline-flex items-center gap-1.5 rounded-full bg-lav-tint px-2.5 py-1 text-footnote font-medium text-ink-2"><Trend className="size-3.5 shrink-0" aria-hidden="true" />{k.trend?.label ?? 'No change vs 1 h ago'}</span></p>
            {/* The arrow is always there. The words appear beside it on hover, so they never take room from the trend text. */}
            <span className="pointer-events-none absolute bottom-card right-card inline-flex items-center gap-1 text-footnote font-semibold text-accent-ink">
              <span className="hidden opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100 2xl:inline">{hint}</span>
              <ArrowUpRight className="size-4" aria-hidden="true" />
            </span>
          </>
        )
        return to.startsWith('#')
          ? <a key={key} href={to} className={CARD}>{body}</a>
          : <Link key={key} to={to} className={cn(CARD, crit && 'material-card-crit')}>{body}</Link>
      })}
    </section>
  )
}
