import { ArrowRight, ShieldCheck } from 'lucide-react'
import { Card, LinkButton, CardHeader } from '@/components/ui'
import type { QualityStats } from '@/features/verification/stats'
import { ROUTES } from '@/app/routes'

/** Short data-quality summary, kept compact and at the bottom: it matters, but it is not the first thing to read. Counts open flags only. */
export function DataQualityCard({ stats, rangeLabel }: { stats: QualityStats; rangeLabel: string }) {
  const items: [string, number][] = [['Invalid', stats.open.invalid], ['Unit mismatch', stats.open['unit-mismatch']], ['Missing', stats.open.missing], ['Suspicious', stats.open.suspicious], ['Pending review', stats.pending]]
  return (
    <Card>
      {/* The button is a sibling of the text, so on a phone it gets the full width below it. */}
      <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-5">
        <div className="flex min-w-0 max-w-xl items-start gap-4">
          <span className="grid size-11 shrink-0 place-items-center rounded-full bg-accent-tint text-accent-ink"><ShieldCheck className="size-5" aria-hidden="true" /></span>
          <div className="min-w-0 flex-1">
            <CardHeader
              flush
              title="Data quality"
              description={<><span className="num font-semibold text-ink">{stats.requiring.toLocaleString()}</span> of {stats.total.toLocaleString()} records {rangeLabel} have values that staff still need to verify.</>}
            />
          </div>
        </div>
        <LinkButton to={ROUTES.dataQuality.path} variant="secondary">Review data quality<ArrowRight className="size-4" aria-hidden="true" /></LinkButton>
      </div>
      <dl className="mt-6 grid grid-cols-2 gap-x-6 gap-y-4 border-t border-line pt-5 sm:grid-cols-5">
        {items.map(([k, v]) => <div key={k}><dt className="text-footnote text-muted">{k}</dt><dd className="num mt-0.5 text-title2 text-ink">{v}</dd></div>)}
      </dl>
    </Card>
  )
}
