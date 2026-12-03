import type { ComponentProps, ElementType, ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import { cn } from '@/lib/cn'

const TONE = {
  info: { box: 'bg-sunken text-ink-2', icon: 'text-muted' },
  warn: { box: 'bg-mod-tint text-ink', icon: 'text-mod' },
  error: { box: 'bg-crit-tint text-crit', icon: 'text-crit' },
  /** Something that stands outside the real record: simulated results, or data recorded after assessment. */
  outside: { box: 'border border-dashed border-line-strong text-ink-2', icon: 'text-muted' },
}

interface NoticeProps extends Omit<ComponentProps<'div'>, 'title'> {
  tone?: keyof typeof TONE
  icon?: LucideIcon
  /** Only when the icon means something other than the tone, for example "all clear". */
  iconClassName?: string
  action?: ReactNode
}

/** The one box for a short message inside a screen. */
export function Notice({ tone = 'info', icon: Icon, iconClassName, action, className, children, ...rest }: NoticeProps) {
  return (
    <div className={cn('flex flex-wrap items-center justify-between gap-3 rounded-md px-4 py-3 text-callout', TONE[tone].box, className)} {...rest}>
      <div className={cn('flex min-w-0 flex-1 items-start gap-3', !!action && 'basis-64')}>
        {Icon && <Icon className={cn('mt-0.5 size-5 shrink-0', TONE[tone].icon, iconClassName)} aria-hidden="true" />}
        <div className="min-w-0 flex-1">{children}</div>
      </div>
      {action}
    </div>
  )
}

/** A sunken block that groups related details inside a card or dialog. */
export function Well({ as: Tag = 'div', className, ...rest }: ComponentProps<'div'> & { as?: ElementType }) {
  return <Tag className={cn('rounded-md bg-sunken p-4', className)} {...rest} />
}
