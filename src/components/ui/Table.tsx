import type { ComponentProps } from 'react'
import { cn } from '@/lib/cn'

/** Plain table primitives. Wrap in a scroll box so wide tables scroll on phones.
 *  Density comes from --space-row-x / --space-row-y. Make one table denser with className="[--space-row-y:0.5rem]". */
export function TableWrap({ className, ...rest }: ComponentProps<'div'>) {
  return <div tabIndex={0} className={cn('scroll-shadow-x overflow-x-auto rounded-xl shadow-[var(--card-shadow)] [--scroll-bg:var(--card-solid)] focus-visible:outline-2 focus-visible:outline-offset-2', className)} {...rest} />
}
export function Table({ className, ...rest }: ComponentProps<'table'>) {
  return <table className={cn('w-full min-w-[560px] border-collapse text-left', className)} {...rest} />
}
export function THead(props: ComponentProps<'thead'>) {
  return <thead {...props} />
}
export function TBody(props: ComponentProps<'tbody'>) {
  return <tbody className="[&>tr:first-child>td]:border-t-0" {...props} />
}
export function TR({ interactive, className, ...rest }: ComponentProps<'tr'> & { interactive?: boolean }) {
  return <tr className={cn(interactive && 'cursor-pointer transition-colors hover:bg-lav-tint active:bg-accent-tint-hover', className)} {...rest} />
}
export function TH({ className, ...rest }: ComponentProps<'th'>) {
  return <th scope="col" className={cn('border-b border-line bg-lav-tint/50 px-row-x py-3 text-footnote font-semibold text-muted', className)} {...rest} />
}
export function TD({ className, ...rest }: ComponentProps<'td'>) {
  return <td className={cn('border-t border-line px-row-x py-row-y text-callout text-ink', className)} {...rest} />
}
