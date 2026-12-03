import type { ComponentProps } from 'react'
import { Search, X } from 'lucide-react'
import { cn } from '@/lib/cn'

interface SearchInputProps extends Omit<ComponentProps<'input'>, 'type' | 'value' | 'onChange'> {
  value: string
  onValueChange: (v: string) => void
  /** Shown at the right edge when empty, e.g. a shortcut hint. */
  hint?: string
}

/** Capsule search field: tinted well at rest, white with an ink border while typing. */
export function SearchInput({ value, onValueChange, hint, className, ...rest }: SearchInputProps) {
  return (
    <div className={cn('relative', className)}>
      <Search className="pointer-events-none absolute left-4 top-1/2 size-[18px] -translate-y-1/2 text-muted" aria-hidden="true" />
      <input
        type="search"
        value={value}
        onChange={(e) => onValueChange(e.target.value)}
        className="field h-11 w-full rounded-md pl-11 pr-12 text-callout font-medium text-ink [--field-fill:var(--sunken)] placeholder:text-muted focus:[--field-fill:var(--surface)] disabled:cursor-not-allowed disabled:opacity-60 [&::-webkit-search-cancel-button]:hidden"
        {...rest}
      />
      {value ? (
        <button type="button" onClick={() => onValueChange('')} aria-label="Clear search" className="absolute right-2 top-1/2 grid size-7 -translate-y-1/2 place-items-center rounded-full bg-line text-ink-2 transition-colors hover:bg-line-strong hover:text-ink pointer-coarse:size-9">
          <X className="size-3.5" aria-hidden="true" />
        </button>
      ) : hint ? (
        <kbd className="pointer-events-none absolute right-3 top-1/2 hidden -translate-y-1/2 rounded-xs bg-surface px-1.5 py-0.5 font-sans text-caption font-semibold text-muted shadow-xs lg:block">{hint}</kbd>
      ) : null}
    </div>
  )
}
