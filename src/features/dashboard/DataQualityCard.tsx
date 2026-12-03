import { Link } from 'react-router-dom'
import { ArrowRight, ShieldCheck } from 'lucide-react'
import { Card } from '@/components/ui'
import type { QualityStats } from '@/features/verification/stats'
import { ROUTES } from '@/app/routes'

/** Short data-quality summary, kept compact and at the bottom: it matters, but it is not the first thing to read. Counts open flags only. */
export function DataQualityCard({ stats, rangeLabel }: { stats: QualityStats; rangeLabel: string }) {
  const items: [string, number][] = [['Invalid', stats.open.invalid], ['Unit mismatch', stats.open['unit-mismatch']], ['Missing', stats.open.missing], ['Suspicious', stats.open.suspicious], ['Pending review', stats.pending]]
  return (
    <Card padding="lg">
      <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-5">
        <div className="flex min-w-0 max-w-xl items-start gap-4">
          <span className="grid size-11 shrink-0 place-items-center rounded-full bg-accent-tint text-accent-ink"><ShieldCheck className="size-5" aria-hidden="true" /></span>
          <div>
            <h2 className="text-title3 text-ink">Data quality</h2>
            <p className="mt-1 text-callout text-muted"><span className="num font-semibold text-ink">{stats.requiring.toLocaleString()}</span> of {stats.total.toLocaleString()} records {rangeLabel} have values that staff still need to verify.</p>
          </div>
        </div>
        <Link to={ROUTES.dataQuality.path} className="inline-flex items-center gap-2 rounded-md bg-accent-tint px-4 py-2.5 text-callout font-semibold text-accent-ink transition-colors hover:bg-accent-tint-hover active:bg-accent-tint-active">Review data quality<ArrowRight className="size-4" aria-hidden="true" /></Link>
      </div>
      <dl className="mt-6 grid grid-cols-2 gap-x-6 gap-y-4 border-t border-separator pt-5 sm:grid-cols-5">
        {items.map(([k, v]) => <div key={k}><dt className="text-footnote text-muted">{k}</dt><dd className="num mt-0.5 text-title2 text-ink">{v}</dd></div>)}
      </dl>
    </Card>
  )
}
