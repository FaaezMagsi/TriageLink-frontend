import { CircleCheck, CircleHelp, CircleDashed, Clock3, CloudOff, Gauge, ShieldAlert, UserRoundCheck, type LucideIcon } from 'lucide-react'
import { cn } from '@/lib/cn'
import { FLAG_STYLE } from '@/lib/severity'
import { ML_STATE_META, SAFETY_DISCLAIMER, type ClinicianDecision, type MlState } from '@/lib/ml'
import type { Severity } from '@/types/triage'
import { SeverityBadge, Notice, SimulatedBadge } from '@/components/ui'
import type { FlagLevel } from '@/types/triage'

const NO_MODEL = 'Produced by a demo generator. There is no trained model.'

const ICON: Record<MlState, { Icon: LucideIcon; level: FlagLevel }> = {
  pending: { Icon: Clock3, level: 'miss' },
  completed: { Icon: CircleCheck, level: 'ok' },
  insufficient: { Icon: CircleDashed, level: 'miss' },
  unverified: { Icon: CircleHelp, level: 'warn' },
  'low-confidence': { Icon: Gauge, level: 'warn' },
  unavailable: { Icon: CloudOff, level: 'miss' },
  'review-required': { Icon: UserRoundCheck, level: 'info' },
}

/** ML result state with an icon, so meaning never depends on colour. */
export function MlStateBadge({ state, className }: { state: MlState; className?: string }) {
  const { Icon, level } = ICON[state]
  return <span title={ML_STATE_META[state].meaning} className={cn('inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1 text-footnote font-semibold', FLAG_STYLE[level], className)}><Icon className="size-3.5" aria-hidden="true" />{ML_STATE_META[state].label}</span>
}

/** Marks anything that comes from the demo generator, not from a model. */
export function SimulatedTag() {
  return <SimulatedBadge label="Simulated" title={NO_MODEL} />
}

export function SafetyDisclaimer({ className }: { className?: string }) {
  return <Notice role="note" icon={ShieldAlert} className={cn('font-medium text-ink', className)}>{SAFETY_DISCLAIMER}</Notice>
}

/** ML predicted category. Always labelled as ML and simulated. */
export function MlCategory({ category, state }: { category: Severity | null; state: MlState }) {
  if (!category) return <span className="text-callout text-muted">{ML_STATE_META[state].label}</span>
  return <span className="inline-flex flex-wrap items-center gap-x-2.5 gap-y-1"><SeverityBadge level={category} /><SimulatedTag /></span>
}

/** The ML category and its state on short lines, for table rows. Still labelled as simulated. */
export function MlCategoryStacked({ category, state }: { category: Severity; state: MlState }) {
  const { Icon } = ICON[state]
  return (
    <span className="flex flex-col gap-1">
      <span className="flex flex-wrap items-center gap-x-2"><SeverityBadge level={category} /><span className="text-footnote text-muted" title={NO_MODEL}>Simulated</span></span>
      <span title={ML_STATE_META[state].meaning} className={cn('flex items-start gap-1.5 text-footnote', state === 'completed' ? 'text-muted' : 'font-semibold text-ink')}><Icon className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />{ML_STATE_META[state].label}</span>
    </span>
  )
}

/** Clinician-confirmed priority. Separate from the ML category, never inferred from it. */
export function ConfirmedPriority({ decision, differs }: { decision: ClinicianDecision | null; differs?: boolean }) {
  if (!decision) return <span className="text-callout text-muted">Not confirmed</span>
  return <span className="inline-flex flex-col gap-0.5"><SeverityBadge level={decision.priority} />{differs && <span className="text-footnote font-medium text-ink-2">Differs from ML</span>}</span>
}
