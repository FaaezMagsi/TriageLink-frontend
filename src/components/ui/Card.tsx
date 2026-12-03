import type { ComponentProps, ReactNode } from 'react'
import { cn } from '@/lib/cn'

type Variant = 'elevated' | 'tinted'
type Pad = 'none' | 'sm' | 'md'

const VARIANT: Record<Variant, string> = {
  elevated: 'material-card',
  tinted: 'bg-sunken shadow-xs',
}
const PAD: Record<Pad, string> = { none: '', sm: 'p-4', md: 'p-card' }

interface CardProps extends ComponentProps<'div'> {
  variant?: Variant
  padding?: Pad
}

export function Card({ variant = 'elevated', padding = 'md', className, ...rest }: CardProps) {
  return <div data-reveal className={cn('rounded-xl', VARIANT[variant], PAD[padding], className)} {...rest} />
}

export function CardHeader({ title, description, action, flush, titleProps }: { title: ReactNode; description?: ReactNode; action?: ReactNode; /** No space below, for headers that sit in their own padded row. */ flush?: boolean; /** For an id, or to let the heading take focus. */ titleProps?: ComponentProps<'h2'> }) {
  return (
    <div className={cn('flex flex-col items-start gap-x-4 gap-y-2 sm:flex-row sm:justify-between', !flush && 'mb-5')}>
      <div className="min-w-0">
        <h2 {...titleProps} className={cn('text-title3 text-ink', titleProps?.className)}>{title}</h2>
        {description && <p className="mt-1 text-callout text-muted">{description}</p>}
      </div>
      {action}
    </div>
  )
}

/** The small label above a grouped list, as on the Settings screen. Not for card titles: those use CardHeader. */
export function GroupLabel({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return <div className="mb-2 flex items-center justify-between gap-3 px-4"><h2 className="text-footnote font-semibold text-muted">{children}</h2>{action}</div>
}
