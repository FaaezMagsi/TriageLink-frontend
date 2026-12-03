import type { analytics } from '@/data/mock/analytics'
import { useRevealOnce } from '@/hooks/useRevealOnce'
import { cn } from '@/lib/cn'

/** Rooms in use by zone. The bars fill from empty the first time they are seen. */
export function CapacityList({ zones }: { zones: ReturnType<typeof analytics>['capacity'] }) {
  const { ref, className } = useRevealOnce<HTMLUListElement>('analytics-capacity')
  return (
    <ul ref={ref} className={cn('mt-4 space-y-4', className)}>
      {zones.map((z) => (
        <li key={z.zone}>
          <div className="flex items-baseline justify-between text-callout"><span className="text-ink">{z.zone}</span><span className="num text-ink-2">{z.occupied} / {z.total} ({z.pct}%)</span></div>
          <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-sunken" role="progressbar" aria-label={`${z.zone} utilisation`} aria-valuenow={z.pct} aria-valuemin={0} aria-valuemax={100}><div className={cn('draw-bar h-full rounded-full transition-[width] duration-700 ease-[var(--ease-ios)]', z.pct >= 100 ? 'bg-crit-dot' : z.pct >= 85 ? 'bg-high-dot' : 'bg-ink-2')} style={{ width: `${Math.min(100, z.pct)}%` }} /></div>
        </li>
      ))}
    </ul>
  )
}
