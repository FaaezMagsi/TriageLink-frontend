import type { Encounter } from '@/data/mock'
import { isActive } from '@/data/mock/selectors'
import { HELD_PRIORITY, effectivePriority } from '@/features/triage-queue/queue'
import type { TriageView } from '@/lib/ml'
import type { Severity } from '@/types/triage'

/** The same rules as the Triage Queue. Only active patients are held: a discharged one with no priority has none. */
export const listPriority = (view: Pick<TriageView, 'decision' | 'ml'>, e: Encounter): Severity | null => effectivePriority(view) ?? (isActive(e) ? HELD_PRIORITY : null)
