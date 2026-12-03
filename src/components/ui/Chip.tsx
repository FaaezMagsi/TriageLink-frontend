import type { ComponentProps } from 'react'
import { cn } from '@/lib/cn'

/** Toggle chip for multi-select lists such as medical history. */
export function Chip({ pressed, className, ...rest }: ComponentProps<'button'> & { pressed: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      className={cn(
        'h-10 rounded-full px-4 text-callout font-semibold transition-[background-color,color] transition-ios active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-45 disabled:active:scale-100 pointer-coarse:h-11',
        pressed ? 'bg-primary text-primary-ink hover:bg-primary-hover' : 'bg-sunken text-ink-2 hover:bg-line hover:text-ink active:bg-line-strong',
        className,
      )}
      {...rest}
    />
  )
}
