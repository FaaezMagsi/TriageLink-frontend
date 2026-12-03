import { useRef, type ReactNode } from 'react'
import { cn } from '@/lib/cn'
import { useScrollReveal } from '@/hooks/useScrollReveal'

/** Consistent page width and spacing. `narrow` suits forms and detail screens. */
export function Page({ children, narrow }: { children: ReactNode; narrow?: boolean }) {
  const ref = useRef<HTMLDivElement>(null)
  // Sections, cards and list items ease in as they scroll into view.
  useScrollReveal(ref)
  return <div ref={ref} className={cn('mx-auto flex w-full flex-col gap-section px-page-x py-page-y', narrow ? 'max-w-4xl' : 'max-w-[90rem]')}>{children}</div>
}
