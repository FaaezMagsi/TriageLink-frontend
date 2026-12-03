import type { ComponentProps, ReactNode } from 'react'
import { Check, LoaderCircle } from 'lucide-react'
import { Link, type LinkProps } from 'react-router-dom'
import { cn } from '@/lib/cn'

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger'
type Size = 'sm' | 'md' | 'lg'

/** Every variant defines the same states: rest, hover, active (pressed), focus (global outline), disabled, loading. */
const VARIANT: Record<Variant, string> = {
  primary: 'bg-primary text-primary-ink hover:bg-primary-hover active:bg-primary-hover',
  secondary: 'bg-accent-tint text-accent-ink hover:bg-accent-tint-hover active:bg-accent-tint-active',
  ghost: 'bg-sunken text-ink-2 hover:bg-line hover:text-ink active:bg-line-strong',
  danger: 'bg-crit-tint text-crit hover:bg-crit-tint-hover active:bg-crit-tint-active',
}
/** Compact on a pointer, 44 px on touch. */
const SIZE: Record<Size, string> = {
  sm: 'h-9 px-4 text-callout gap-2 pointer-coarse:h-11',
  md: 'h-11 px-5 text-body gap-2',
  lg: 'h-12 px-7 text-headline gap-2.5',
}

// One shape for every button. Pills are kept for chips and segmented controls.
// The press responds in 100 ms, colour and shadow settle on the standard curve.
const BASE = 'inline-flex select-none items-center justify-center rounded-md font-semibold active:scale-[0.97] [transition:transform_100ms_ease-out,background-color_var(--dur-base)_var(--ease-ios),box-shadow_var(--dur-base)_var(--ease-ios)]'

interface ButtonProps extends ComponentProps<'button'> {
  variant?: Variant
  size?: Size
  loading?: boolean
  /** The action just finished: the spinner gives way to a drawn tick. */
  success?: boolean
  leftIcon?: ReactNode
  fullWidth?: boolean
}

/** Filled buttons. The primary variant is the one main action on a screen. */
export function Button({ variant = 'primary', size = 'md', loading, success, leftIcon, fullWidth, className, children, disabled, type = 'button', ...rest }: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading || success}
      aria-busy={(loading && !success) || undefined}
      className={cn(
        BASE, VARIANT[variant], SIZE[size],
        disabled && !loading && !success && 'opacity-45 shadow-none active:scale-100',
        loading && !success && 'cursor-progress active:scale-100',
        success && 'cursor-default active:scale-100',
        fullWidth && 'w-full', className,
      )}
      {...rest}
    >
      {success ? <span className="animate-pop inline-flex"><Check className="tick-draw size-5" aria-hidden="true" /></span> : loading ? <LoaderCircle className="size-5 animate-spin" aria-hidden="true" /> : leftIcon}
      {children}
    </button>
  )
}

/** A link that looks and measures like a button. Use it when the action goes to another screen. */
export function LinkButton({ variant = 'primary', size = 'md', leftIcon, className, children, ...rest }: LinkProps & { variant?: Variant; size?: Size; leftIcon?: ReactNode }) {
  return (
    <Link className={cn(BASE, VARIANT[variant], SIZE[size], className)} {...rest}>
      {leftIcon}
      {children}
    </Link>
  )
}
