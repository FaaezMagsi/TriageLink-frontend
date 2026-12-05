import { useId } from 'react'
import { motion } from 'framer-motion'
import { cn } from '@/lib/cn'
import { spring } from '@/design/motion'

interface Props<T extends string> {
  options: readonly T[]
  value: T
  onChange: (v: T) => void
  label: string
  className?: string
  /** A plain filled track with a solid selection, quieter than the glass one. */
  flat?: boolean
}

/** Capsule segmented control. Arrow keys move between options. */
export function SegmentedControl<T extends string>({ options, value, onChange, label, className, flat }: Props<T>) {
  const pill = useId()
  /** Moves from the focused option, so it also works when nothing is selected yet. */
  const move = (group: HTMLElement, dir: number) => {
    const radios = [...group.querySelectorAll<HTMLButtonElement>('[role="radio"]')]
    const from = radios.indexOf(document.activeElement as HTMLButtonElement)
    const next = (Math.max(from, 0) + dir + options.length) % options.length
    radios[next]?.focus()
    onChange(options[next]!)
  }
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={cn(flat ? 'segment-flat' : 'material-track', 'flex gap-0.5 overflow-x-auto rounded-full p-1 [scrollbar-width:none] sm:gap-1 [&::-webkit-scrollbar]:hidden', className)}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); move(e.currentTarget, 1) }
        if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); move(e.currentTarget, -1) }
      }}
    >
      {options.map((o) => {
        const on = o === value
        return (
          <button
            key={o}
            type="button"
            role="radio"
            aria-checked={on}
            // If nothing is selected, the first option stays reachable by keyboard.
            tabIndex={on || (!options.includes(value) && o === options[0]) ? 0 : -1}
            onClick={() => onChange(o)}
            className={cn(
              'relative h-9 min-w-fit flex-auto whitespace-nowrap rounded-full px-1.5 sm:flex-1 sm:px-3 text-callout font-semibold transition-[color,transform] active:scale-[0.97] pointer-coarse:h-11',
              on ? 'text-ink' : cn('text-muted hover:text-ink', flat ? 'hover:bg-line/60 dark:hover:bg-lav-tint' : 'hover:bg-lav-tint'),
            )}
          >
            {on && <motion.span layoutId={pill} transition={spring} className={cn(flat ? 'segment-flat-pill' : 'material-pill', 'pill-edge absolute inset-0 rounded-full')} aria-hidden="true" />}
            <span className="relative">{o}</span>
          </button>
        )
      })}
    </div>
  )
}
