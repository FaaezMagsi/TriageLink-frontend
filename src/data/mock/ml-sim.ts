import { SEVERITIES, type Severity } from '@/types/triage'
import { VITALS } from '@/lib/vitals'
import { MODEL_INFO, type ClinicianDecision, type Factor, type MlAssessment, type MlOverride, type TriageView } from '@/lib/ml'
import type { Entered } from '@/lib/validation'
import { hashId } from './anomalies'
import type { Encounter } from './types'

/**
 * SIMULATED assessment generator. There is no trained model.
 * The "predicted" category is taken from the dataset label recorded for the demo patient, nudged one step for a
 * small share of patients so the screens can show a disagreement. It exists only so the review workflow can be
 * demonstrated and it must always be shown as simulated.
 */
const MIN = 60_000

export interface MlSeed { unavailable: boolean; pendingSeed: boolean; lowConf: boolean; shift: -1 | 0 | 1; decision: ClinicianDecision | null; assessedAt: number }

export function mlSeed(e: Encounter, now: number): MlSeed {
  const h = hashId(`${e.id}:ml`)
  const roll = h % 100
  const unavailable = roll < 8
  const recent = now - e.arrivedAt < 8 * MIN
  const pendingSeed = !unavailable && (recent || (roll >= 8 && roll < 20))
  const lowConf = roll >= 20 && roll < 34
  const s = (h >> 8) % 10
  const shift: -1 | 0 | 1 = s === 0 ? -1 : s === 1 ? 1 : 0
  const decided = (e.status === 'In treatment' || e.status === 'Observation') && !unavailable && !pendingSeed && (h >> 4) % 10 < 6
  const decision = decided ? { priority: e.priority, by: e.doctor ?? 'Doctor', at: e.times.treatmentAt } : null
  return { unavailable, pendingSeed, lowConf, shift, decision, assessedAt: e.times.triagedAt + MIN }
}

const missingCount = (x: Entered) => VITALS.filter((v) => x.vitals[v.key] == null).length

/** Plain input checks against the usual range. These are NOT a model explanation. */
export function inputFactors(x: Entered): Factor[] {
  const out: (Factor & { score: number })[] = []
  for (const v of VITALS) {
    const val = x.vitals[v.key]
    if (val == null) continue
    const [lo, hi] = v.usual
    if (val < lo) out.push({ id: v.key, label: v.label, detail: `${val} ${v.unit} is below the usual range (${lo} to ${hi}).`, direction: 'below', score: (lo - val) / (hi - lo || 1) })
    else if (val > hi) out.push({ id: v.key, label: v.label, detail: `${val} ${v.unit} is above the usual range (${lo} to ${hi}).`, direction: 'above', score: (val - hi) / (hi - lo || 1) })
  }
  return out.sort((a, b) => b.score - a.score).slice(0, 4).map(({ score: _s, ...f }) => f)
}

/** Combine data quality, the simulated result and this session's actions into what the screens show. */
export function resolveTriage(e: Encounter, now: number, blocking: number, entered: Entered, ov: MlOverride | undefined): TriageView {
  const seed = mlSeed(e, now)
  const decision = ov?.decision ?? seed.decision
  const missing = missingCount(entered)
  const reassess = ov?.reassessAt != null && ov.reassessAt > (ov.ranAt ?? 0)
  const ran = ov?.ranAt != null
  let state: MlAssessment['state']
  let reason: string
  if (blocking > 0) { state = 'unverified'; reason = `${blocking} ${blocking === 1 ? 'input is' : 'inputs are'} not confirmed. Verify or correct them in Data Quality.` }
  else if (missing >= 3 || entered.age == null) { state = 'insufficient'; reason = `${missing >= 3 ? `${missing} of 8 vital signs are missing` : 'Age is missing'}. Add the missing values or continue with clinical judgement.` }
  else if (seed.unavailable && !ov?.retried) { state = 'unavailable'; reason = 'The simulated service did not respond. Triage continues without it. Retry when ready.' }
  else if (reassess) { state = 'pending'; reason = 'Reassessment was requested. Run the assessment again.' }
  else if (seed.pendingSeed && !ran) { state = 'pending'; reason = 'Waiting for the first assessment. Run it when the initial values are final.' }
  else if (decision) { state = 'completed'; reason = 'A clinician confirmed a priority.' }
  else if (seed.lowConf) { state = 'low-confidence'; reason = 'The model signalled low certainty for this case. No score is shown.' }
  else { state = 'review-required'; reason = 'A result is ready and waiting for a clinician to confirm a priority.' }

  const hasResult = state === 'completed' || state === 'low-confidence' || state === 'review-required'
  const base = SEVERITIES.indexOf(e.priority)
  const predicted: Severity | null = hasResult ? SEVERITIES[Math.max(0, Math.min(3, base + seed.shift))]! : null
  const ml: MlAssessment = {
    state, predicted, assessedAt: hasResult ? (ov?.ranAt ?? seed.assessedAt) : null,
    modelVersion: MODEL_INFO.version, simulated: true, reason, factors: hasResult ? inputFactors(entered) : [],
    blocking, missingVitals: missing, reassessRequested: reassess,
  }
  return { ml, decision, events: ov?.events ?? [], differs: !!decision && !!predicted && decision.priority !== predicted }
}
