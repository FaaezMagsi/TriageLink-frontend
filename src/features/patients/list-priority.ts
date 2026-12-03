import type { Encounter } from '@/data/mock'
import { isActive, type PriorityOf } from '@/data/mock/selectors'
import { HELD_PRIORITY, effectivePriority } from '@/features/triage-queue/queue'
import type { TriageView } from '@/lib/ml'
import type { Severity } from '@/types/triage'

/** The same rules as the Triage Queue. Only active patients are held: a discharged one with no priority has none. */
export const listPriority = (view: Pick<TriageView, 'decision' | 'ml'>, e: Encounter): Severity | null => effectivePriority(view) ?? (isActive(e) ? HELD_PRIORITY : null)

/** The rule as a lookup that works each patient out once. */
export function createPriorityOf(resolve: (e: Encounter) => Pick<TriageView, 'decision' | 'ml'>): PriorityOf {
  const seen = new Map<Encounter, Severity | null>()
  return (e) => {
    let level = seen.get(e)
    if (level === undefined) { level = listPriority(resolve(e), e); seen.set(e, level) }
    return level
  }
}

/** The same thing in words, for places that can only draw a mark. */
export function priorityWords(view: Pick<TriageView, 'decision' | 'ml'>, e: Encounter): string {
  if (view.decision) return `${view.decision.priority}, confirmed`
  if (view.ml.predicted) return `${view.ml.predicted}, simulated ML, not confirmed`
  return isActive(e) ? `held at ${HELD_PRIORITY}, not confirmed` : 'no priority recorded'
}
