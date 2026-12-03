import type { ReactNode } from 'react'
import { CircleAlert, LoaderCircle } from 'lucide-react'
import { cn } from '@/lib/cn'
import { AnimatedNumber } from './AnimatedNumber'

export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden="true" className={cn('skeleton rounded-md', className)} />
}

/** Placeholder shapes while content loads. Announced once as "Loading" for screen readers. */
export function LoadingSkeleton({ variant = 'card', lines = 3, className }: { variant?: 'card' | 'list' | 'text'; lines?: number; className?: string }) {
  return (
    <div role="status" aria-label="Loading" className={cn(variant === 'card' && 'rounded-xl bg-surface p-card shadow-md', className)}>
      {variant === 'card' && <Skeleton className="mb-5 h-6 w-1/3" />}
      <div className="flex flex-col gap-3">
        {Array.from({ length: lines }, (_, i) => (
          variant === 'list'
            ? <div key={i} className="flex items-center gap-4"><Skeleton className="size-11 rounded-full" /><div className="flex flex-1 flex-col gap-2"><Skeleton className="h-4 w-1/2" /><Skeleton className="h-3 w-1/3" /></div></div>
            : <Skeleton key={i} className={cn('h-4', i === lines - 1 ? 'w-2/3' : 'w-full')} />
        ))}
      </div>
      <span className="sr-only">Loading</span>
    </div>
  )
}

/** Inline spinner for a region that is working. Keeps turning (slowly) when Reduce Motion is on. */
export function Spinner({ label = 'Loading', className }: { label?: string; className?: string }) {
  return (
    <span role="status" className={cn('inline-flex items-center gap-2 text-callout text-muted', className)}>
      <LoaderCircle className="size-5 animate-spin" aria-hidden="true" />
      {label}
    </span>
  )
}

/** An empty screen explains what to do next. */
export function EmptyState({ icon, title, description, action }: { icon?: ReactNode; title: string; description: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-xl bg-surface px-8 py-14 text-center shadow-md">
      {icon && <div className="grid size-14 place-items-center rounded-full bg-accent-tint text-accent-ink">{icon}</div>}
      <h2 className="text-title3 text-ink">{title}</h2>
      <p className="max-w-sm text-callout text-muted">{description}</p>
      {action && <div className="mt-2">{action}</div>}
    </div>
  )
}

/** Something went wrong. Says what happened and offers a way forward. Announced immediately. */
export function ErrorState({ title, description, action, className }: { title: string; description: string; action?: ReactNode; className?: string }) {
  return (
    <div role="alert" className={cn('flex flex-col items-center gap-3 rounded-xl bg-surface px-8 py-14 text-center shadow-md', className)}>
      <div className="grid size-14 place-items-center rounded-full bg-error-tint text-error"><CircleAlert className="size-7" aria-hidden="true" /></div>
      <h2 className="text-title3 text-ink">{title}</h2>
      <p className="max-w-sm text-callout text-muted">{description}</p>
      {action && <div className="mt-2">{action}</div>}
    </div>
  )
}

/** Large number with a label. Used for queue counts. */
export function StatTile({ label, value, hint, tint, text, dot }: { label: string; value: number | string; hint: string; tint: string; text: string; dot: string }) {
  return (
    <div data-reveal className={cn('rounded-xl px-6 py-5', tint)}>
      <div className="flex items-center justify-between">
        <span className={cn('text-headline', text)}>{label}</span>
        <span className={cn('size-3 rounded-full', dot)} aria-hidden="true" />
      </div>
      <div className="num mt-4 text-value text-ink"><AnimatedNumber value={value} /></div>
      <p className="mt-2 text-callout text-ink-2">{hint}</p>
    </div>
  )
}
