import { LoaderCircle, RefreshCw } from 'lucide-react'
import { Button, PrioritySegment, SegmentedControl } from '@/components/ui'
import { RANGES, type RangeKey } from '@/data/mock'
import type { PriorityFilter } from '@/data/mock'
import { formatClock } from '@/lib/time'

const RANGE_LABELS = ['Today', '24 hours', '7 days', '30 days'] as const
type RangeLabel = (typeof RANGE_LABELS)[number]
const toLabel = (r: RangeKey): RangeLabel => RANGE_LABELS[RANGES.findIndex((x) => x.value === r)]!
const toKey = (l: RangeLabel): RangeKey => RANGES[RANGE_LABELS.indexOf(l)]!.value

interface Props {
  range: RangeKey
  onRange: (r: RangeKey) => void
  priority: PriorityFilter
  onPriority: (p: PriorityFilter) => void
  refreshing: boolean
  onRefresh: () => void
  updatedAt: number
  /** How far the demo clock is ahead of real time, in milliseconds. */
  ahead: number
}

export function DashboardToolbar({ range, onRange, priority, onPriority, refreshing, onRefresh, updatedAt, ahead }: Props) {
  const aheadMin = Math.round(ahead / 60_000)
  return (
    <section aria-label="Dashboard filters" className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <SegmentedControl label="Date range" options={RANGE_LABELS} value={toLabel(range)} onChange={(l) => onRange(toKey(l))} className="w-full sm:w-[22rem]" />
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <p className="text-footnote text-muted" aria-live="polite">
            {refreshing ? 'Refreshing…' : <>Updated <span className="num font-semibold text-ink-2">{formatClock(updatedAt)}</span> · simulated{aheadMin > 0 && ` · ${aheadMin} min ahead of real time`}</>}
          </p>
          <Button variant="secondary" size="sm" onClick={onRefresh} disabled={refreshing} leftIcon={refreshing ? <LoaderCircle className="size-4 animate-spin" aria-hidden="true" /> : <RefreshCw className="size-4" aria-hidden="true" />}>
            Refresh
          </Button>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <PrioritySegment selected={priority === 'all' ? [] : [priority]} onChange={(next) => onPriority(next[0] ?? 'all')} />
        <p className="hidden text-footnote text-muted sm:block">Priority filters next to be seen, needs attention, arrivals and recent patients.</p>
      </div>
    </section>
  )
}
