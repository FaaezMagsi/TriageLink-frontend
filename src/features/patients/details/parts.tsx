import type { ReactNode } from 'react'
import { Lock, Info } from 'lucide-react'
import { cn } from '@/lib/cn'
import { FlagBadge, Notice } from '@/components/ui'
import { CategoryBadge, VerificationStatusLabel } from '@/components/validation/badges'
import type { InitialField } from './initial-fields'

export function Rows({ rows, className }: { rows: [string, ReactNode][]; className?: string }) {
  return (
    <dl className={cn('divide-y divide-line text-callout', className)}>
      {rows.map(([k, v]) => (
        <div key={k} className="grid grid-cols-[minmax(0,8.5rem)_1fr] gap-x-5 py-3 first:pt-0 last:pb-0">
          <dt className="text-muted">{k}</dt>
          <dd className="min-w-0 break-words font-medium text-ink">{v}</dd>
        </div>
      ))}
    </dl>
  )
}

export const Pending = ({ children = 'Not recorded yet' }: { children?: ReactNode }) => <span className="font-normal text-muted">{children}</span>

/** Explains which side of the line a tab sits on. */
export function Scope({ kind, children }: { kind: 'initial' | 'post' | 'info'; children: ReactNode }) {
  return <Notice tone={kind === 'post' ? 'outside' : 'info'} icon={kind === 'post' ? Lock : Info}>{children}</Notice>
}

export function ValueCell({ x }: { x: InitialField }) {
  return (
    <>
      <span className={cn('num font-medium', x.missing && 'text-muted')}>{x.value}</span>
      {x.original && <span className="num block text-footnote text-muted">Originally entered: {x.original}</span>}
    </>
  )
}

export function CheckCell({ x }: { x: InitialField }) {
  if (x.issue) return <div className="flex flex-col items-start gap-1.5"><CategoryBadge category={x.issue.category} /><VerificationStatusLabel status={x.issue.status} className="text-footnote" /></div>
  if (x.missing) return <FlagBadge level="miss">Missing</FlagBadge>
  return <span className="text-callout text-muted">No issue found</span>
}


