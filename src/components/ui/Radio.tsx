import { useId, type ComponentProps, type ReactNode } from 'react'
import { cn } from '@/lib/cn'

interface RadioProps extends Omit<ComponentProps<'input'>, 'type'> { label: string; hint?: string }

/** Round counterpart of Checkbox, same 44 px row and states. Use inside RadioGroup so the options share a name. */
export function Radio({ label, hint, className, id, ...rest }: RadioProps) {
  const auto = useId()
  const rid = id ?? auto
  return (
    <label htmlFor={rid} className={cn('inline-flex min-h-11 cursor-pointer items-center gap-3 text-callout font-medium text-ink-2 has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-60', className)}>
      <span className="relative grid size-6 shrink-0 place-items-center">
        <input id={rid} type="radio" className="peer absolute inset-0 m-0 size-full cursor-pointer appearance-none rounded-full bg-surface ring-1 ring-inset ring-[color:var(--field-edge)] transition-colors hover:ring-accent checked:bg-[var(--on-fill)] checked:ring-0 disabled:cursor-not-allowed" {...rest} />
        <span className="pointer-events-none relative size-2.5 rounded-full bg-primary-ink opacity-0 transition-opacity peer-checked:opacity-100" aria-hidden="true" />
      </span>
      <span>
        {label}
        {hint && <span className="block text-footnote font-normal text-muted">{hint}</span>}
      </span>
    </label>
  )
}

/** Groups radios under a visible legend, announced as one group by screen readers. */
export function RadioGroup({ legend, error, children, className }: { legend: string; error?: string; children: ReactNode; className?: string }) {
  return (
    <fieldset className={cn('flex flex-col gap-0.5', className)} aria-invalid={error ? true : undefined}>
      <legend className="mb-1 px-0.5 text-footnote font-semibold text-ink-2">{legend}</legend>
      {children}
      {error && <p role="alert" className="px-0.5 text-footnote font-medium text-error">{error}</p>}
    </fieldset>
  )
}
