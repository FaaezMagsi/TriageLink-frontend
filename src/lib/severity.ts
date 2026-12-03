import type { FlagLevel, Severity } from '@/types/triage'

/** Full class strings so Tailwind can see them. Colour always means the same priority.
 *  FLAG_STYLE uses the status tokens (success/warning/error): data-quality outcomes are not clinical priority. */
export const SEVERITY_STYLE: Record<Severity, { text: string; tint: string; dot: string; hint: string }> = {
  Critical: { text: 'text-crit', tint: 'bg-crit-tint', dot: 'bg-crit-dot', hint: 'Immediate attention' },
  High: { text: 'text-high', tint: 'bg-high-tint', dot: 'bg-high-dot', hint: 'See urgently' },
  Moderate: { text: 'text-mod', tint: 'bg-mod-tint', dot: 'bg-mod-dot', hint: 'See soon' },
  Low: { text: 'text-low', tint: 'bg-low-tint', dot: 'bg-low-dot', hint: 'Routine care' },
}

export const FLAG_STYLE: Record<FlagLevel, string> = {
  error: 'text-error bg-error-tint',
  warn: 'text-warning bg-warning-tint',
  miss: 'text-ink-2 bg-sunken',
  info: 'text-accent-ink bg-accent-tint',
  ok: 'text-success bg-success-tint',
}

/** Lower number = more urgent. Used to sort queues. */
export const PRIORITY_RANK: Record<Severity, number> = { Critical: 0, High: 1, Moderate: 2, Low: 3 }
