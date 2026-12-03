import { useId, type ComponentProps } from 'react'
import { Check } from 'lucide-react'
import { cn } from '@/lib/cn'

interface Props extends Omit<ComponentProps<'input'>, 'type'> { label: string }

/** 24 px box inside a 44 px row. The real input stays in the page so keyboard and screen readers work.
 *  States: rest · hover · checked · focus (global outline) · disabled · invalid. */
export function Checkbox({ label, className, id, ...rest }: Props) {
  const auto = useId()
  const cid = id ?? auto
  return (
    <label htmlFor={cid} className={cn('inline-flex min-h-11 cursor-pointer items-center gap-3 text-callout font-medium text-ink-2 has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-60', className)}>
      <span className="relative grid size-6 place-items-center">
        <input id={cid} type="checkbox" className="peer absolute inset-0 m-0 size-full cursor-pointer appearance-none rounded-[7px] bg-surface ring-1 ring-inset ring-[color:var(--field-edge)] transition-colors hover:ring-accent checked:bg-[var(--on-fill)] checked:ring-0 disabled:cursor-not-allowed aria-[invalid=true]:ring-2 aria-[invalid=true]:ring-error" {...rest} />
        <Check className="pointer-events-none relative size-4 text-primary-ink opacity-0 transition-opacity peer-checked:opacity-100" style={{ strokeWidth: 2.4 }} aria-hidden="true" />
      </span>
      {label}
    </label>
  )
}
