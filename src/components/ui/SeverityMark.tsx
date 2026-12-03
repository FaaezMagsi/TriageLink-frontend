import { cn } from '@/lib/cn'
import { SEVERITY_STYLE } from '@/lib/severity'
import type { Severity } from '@/types/triage'

/** How many of the four bars light up. Low = 1 … Critical = 4. */
const LEVEL: Record<Severity, number> = { Low: 1, Moderate: 2, High: 3, Critical: 4 }

/** Bar heights in px for each size. */
const HEIGHTS = { sm: [4, 7, 10, 13], md: [5, 8, 11, 14], lg: [7, 11, 15, 19] } as const
const WIDTH = { sm: 'w-[3px]', md: 'w-[3px]', lg: 'w-1' } as const

/** Clinical priority as a small level meter, like signal strength: more bars, more urgent.
 *  It replaces the old coloured dot. The number of bars carries the meaning, colour only supports it,
 *  so it still reads for people who cannot tell the colours apart. Decorative: put the label beside it. */
export function SeverityMark({ level, size = 'md', className, unlit = 'bg-ink-2/20' }: { level: Severity; size?: keyof typeof HEIGHTS; className?: string; /** Class for the bars that are not lit. Pass a light one on a dark background. */ unlit?: string }) {
  const lit = LEVEL[level]
  const dot = SEVERITY_STYLE[level].dot
  return (
    <span aria-hidden="true" className={cn('inline-flex shrink-0 items-end gap-[2px]', className)} style={{ height: HEIGHTS[size][3] }}>
      {HEIGHTS[size].map((h, i) => (
        <span key={i} className={cn('rounded-full', WIDTH[size], i < lit ? dot : unlit)} style={{ height: h }} />
      ))}
    </span>
  )
}
