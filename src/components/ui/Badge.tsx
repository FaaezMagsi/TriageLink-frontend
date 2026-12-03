import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'
import { FLAG_STYLE } from '@/lib/severity'
import { SeverityMark } from './SeverityMark'
import { useFlash } from '@/hooks/useFlash'
import type { FlagLevel, Severity } from '@/types/triage'

/** Clinical priority: a small level meter (more bars, more urgent), then the label in normal text. The label carries the meaning, colour only supports it. */
export function SeverityBadge({ level, size = 'md', className }: { level: Severity; size?: 'md' | 'lg'; className?: string }) {
  const flashing = useFlash(level)
  return (
    <span className={cn('inline-flex items-center gap-2.5 whitespace-nowrap rounded-md font-medium text-ink', size === 'lg' ? 'text-headline' : 'text-callout', flashing && 'animate-flash', className)}>
      <SeverityMark level={level} size={size === 'lg' ? 'lg' : 'md'} />
      {level}
    </span>
  )
}

/** Data-quality flag (error, warning, missing, info, ok). Not a clinical priority. */
export function FlagBadge({ level, children }: { level: FlagLevel; children: ReactNode }) {
  return <span className={cn('inline-flex items-center rounded-full px-3 py-1 text-footnote font-semibold', FLAG_STYLE[level])}>{children}</span>
}
