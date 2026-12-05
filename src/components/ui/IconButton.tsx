import type { ComponentProps, ReactNode } from 'react'
import { cn } from '@/lib/cn'

type Variant = 'ghost' | 'tint' | 'plain'
type Size = 'sm' | 'md' | 'lg'

const VARIANT: Record<Variant, string> = {
  ghost: 'material-control text-ink-2 hover:text-ink',
  tint: 'bg-accent-tint text-accent-ink hover:bg-accent-tint-hover active:bg-accent-tint-active',
  plain: 'text-muted hover:bg-sunken hover:text-ink active:bg-line',
}
/** md and lg are already 44 px or more. sm grows to 44 px on touch. */
const SIZE: Record<Size, string> = { sm: 'size-[36px] pointer-coarse:size-[44px]', md: 'size-[44px]', lg: 'size-[48px]' }

interface IconButtonProps extends Omit<ComponentProps<'button'>, 'aria-label'> {
  /** Required: icon-only buttons need a name for screen readers. */
  label: string
  icon: ReactNode
  variant?: Variant
  size?: Size
  /** Small count shown on the corner, e.g. unread notifications. */
  badge?: number
}

export function IconButton({ label, icon, variant = 'ghost', size = 'md', badge, className, type = 'button', ...rest }: IconButtonProps) {
  return (
    <button
      type={type}
      aria-label={badge ? `${label}, ${badge} new` : label}
      className={cn('relative inline-flex shrink-0 items-center justify-center rounded-full transition-[transform,background-color,color] transition-ios active:scale-95 disabled:cursor-not-allowed disabled:opacity-45 disabled:active:scale-100', VARIANT[variant], SIZE[size], className)}
      {...rest}
    >
      <span aria-hidden="true" className="grid place-items-center [&>svg]:size-[20px]">{icon}</span>
      {!!badge && (
        <span aria-hidden="true" className="num absolute -right-0.5 -top-0.5 grid min-w-[20px] place-items-center rounded-full bg-crit-solid px-1 text-[12px] font-semibold leading-[20px] text-on-crit-solid ring-2 ring-[var(--bg)]">{badge}</span>
      )}
    </button>
  )
}
