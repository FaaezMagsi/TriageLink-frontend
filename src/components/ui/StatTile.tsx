import { cn } from '@/lib/cn'
import { SEVERITY_STYLE } from '@/lib/severity'
import type { Severity } from '@/types/triage'
import { Card } from './Card'

interface StatTileProps {
  label: string
  value: number | string
  unit?: string
  hint?: string
  /** Tints the tile by priority. The label still names the priority, so colour never carries it alone. */
  severity?: Severity
  /** Smaller padding and number, for boards with many tiles. */
  compact?: boolean
}

/** The one tile for a single figure: label, number, then an optional line explaining it. */
export function StatTile({ label, value, unit, hint, severity, compact }: StatTileProps) {
  const sev = severity ? SEVERITY_STYLE[severity] : null
  return (
    <Card variant={sev ? 'tinted' : 'elevated'} padding={compact ? 'sm' : 'md'} className={cn('min-w-0', sev?.tint)}>
      <p className={cn('text-callout', sev ? cn('font-semibold', sev.text) : 'text-muted')}>{label}</p>
      <p className={cn('num text-ink', compact ? 'mt-1 text-title1' : 'mt-2 text-largetitle')}>
        {typeof value === 'number' ? value.toLocaleString() : value}
        {unit && <span className="ml-1 text-callout font-medium text-muted">{unit}</span>}
      </p>
      {hint && <p className={cn('mt-1 text-footnote', sev ? 'text-ink-2' : 'text-muted')}>{hint}</p>}
    </Card>
  )
}
