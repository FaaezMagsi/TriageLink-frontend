import { cn } from '@/lib/cn'
import { StatusDot, type Status } from './StatusBadge'

const initials = (name: string) => name.replace(/^(Dr\.?|Mr\.?|Ms\.?)\s+/i, '').split(/\s+/).slice(0, 2).map((p) => p[0]?.toUpperCase() ?? '').join('')

/** Initials avatar with an optional presence dot. */
export function Avatar({ name, size = 'md', status, className }: { name: string; size?: 'sm' | 'md' | 'lg'; status?: Status; className?: string }) {
  const dim = { sm: 'size-[36px] text-[13px]', md: 'size-[44px] text-callout', lg: 'size-[56px] text-headline' }[size]
  return (
    <span className={cn('relative inline-grid shrink-0 place-items-center rounded-full bg-accent-tint font-semibold text-accent-ink', dim, className)} aria-hidden="true">
      {initials(name)}
      {status && <StatusDot status={status} className="absolute -bottom-0.5 -right-0.5" />}
    </span>
  )
}
