import type { ComponentProps, ReactNode } from 'react'
import { cn } from '@/lib/cn'

type Variant = 'elevated' | 'flat' | 'tinted'
type Pad = 'none' | 'sm' | 'md' | 'lg'

const VARIANT: Record<Variant, string> = {
  elevated: 'bg-surface shadow-md',
  flat: 'bg-surface border border-line',
  tinted: 'bg-sunken',
}
const PAD: Record<Pad, string> = { none: '', sm: 'p-4', md: 'p-card', lg: 'p-card-lg' }

interface CardProps extends ComponentProps<'div'> {
  variant?: Variant
  padding?: Pad
}

export function Card({ variant = 'elevated', padding = 'md', className, ...rest }: CardProps) {
  return <div data-reveal className={cn('rounded-xl', VARIANT[variant], PAD[padding], className)} {...rest} />
}

export function CardHeader({ title, description, action, flush }: { title: ReactNode; description?: ReactNode; action?: ReactNode; /** No space below, for headers that sit in their own padded row. */ flush?: boolean }) {
  return (
    <div className={cn('flex flex-col items-start gap-x-4 gap-y-2 sm:flex-row sm:justify-between', !flush && 'mb-5')}>
      <div className="min-w-0">
        <h2 className="text-title3 text-ink">{title}</h2>
        {description && <p className="mt-1 text-callout text-muted">{description}</p>}
      </div>
      {action}
    </div>
  )
}
