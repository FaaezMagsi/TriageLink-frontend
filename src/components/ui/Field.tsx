import { useId, type ComponentProps, type ReactNode } from 'react'
import { CircleAlert } from 'lucide-react'
import { cn } from '@/lib/cn'
import { CONTROL } from './control'

/** Label, control and hint/error text, wired together for screen readers. Errors carry an icon, not just colour. */
export function Field({ label, hint, error, children }: { label: string; hint?: string; error?: string; children: (props: { id: string; 'aria-describedby'?: string; 'aria-invalid'?: boolean }) => ReactNode }) {
  const id = useId()
  const descId = `${id}-desc`
  const text = error ?? hint
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="px-0.5 text-footnote font-semibold text-ink-2">{label}</label>
      {children({ id, 'aria-describedby': text ? descId : undefined, 'aria-invalid': error ? true : undefined })}
      {text && (
        <p id={descId} className={cn('flex items-start gap-1.5 px-0.5 text-footnote', error ? 'font-medium text-error' : 'text-muted')} role={error ? 'alert' : undefined}>
          {error && <CircleAlert className="mt-px size-4 shrink-0" aria-hidden="true" />}
          {text}
        </p>
      )}
    </div>
  )
}

interface InputProps extends ComponentProps<'input'> {
  /** Unit shown inside the field, e.g. bpm or %. */
  suffix?: string
}

export function Input({ className, suffix, ...rest }: InputProps) {
  if (!suffix) return <input className={cn(CONTROL, className)} {...rest} />
  return (
    <div className="relative">
      <input className={cn(CONTROL, 'pr-16 tabular-nums', className)} {...rest} />
      <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-callout text-muted">{suffix}</span>
    </div>
  )
}

export function Textarea({ className, ...rest }: ComponentProps<'textarea'>) {
  return <textarea className={cn(CONTROL, 'h-auto min-h-28 py-3 leading-snug', className)} {...rest} />
}
