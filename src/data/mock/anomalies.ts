import type { FieldKey } from '@/lib/validation'

export function hashId(id: string): number {
  let h = 2166136261
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619)
  return h >>> 0
}

/** Fictional data-entry slips added to a small share of demo patients so the validation layer has something to catch.
 *  `entered` is what the nurse typed. `rechecked` is what a staff member later records in the seeded history (fictional). */
export interface Anomaly { kind: string; entered: Partial<Record<FieldKey, number | null>>; rechecked: Partial<Record<FieldKey, number>> }

export const ANOMALIES: Anomaly[] = [
  { kind: 'sbp', entered: { Systolic_BP_mmHg: 400 }, rechecked: { Systolic_BP_mmHg: 130 } },
  { kind: 'spo2', entered: { SpO2_percent: 150 }, rechecked: { SpO2_percent: 96 } },
  { kind: 'hr', entered: { Heart_Rate_bpm: -5 }, rechecked: { Heart_Rate_bpm: 82 } },
  { kind: 'age', entered: { Age_Years: -3 }, rechecked: { Age_Years: 34 } },
  { kind: 'temp', entered: { Temperature_C: 99 }, rechecked: { Temperature_C: 37.2 } },
  { kind: 'gcs', entered: { GCS_3_15: 18 }, rechecked: { GCS_3_15: 15 } },
  { kind: 'hr-high', entered: { Heart_Rate_bpm: 195 }, rechecked: {} },
  { kind: 'spo2-low', entered: { SpO2_percent: 55 }, rechecked: {} },
  { kind: 'sbp-high', entered: { Systolic_BP_mmHg: 280 }, rechecked: {} },
  { kind: 'missing', entered: { Heart_Rate_bpm: null, Respiratory_Rate_per_min: null, SpO2_percent: null }, rechecked: {} },
]
const SHARE = 110 // about 10 in 110 patients carry one of the slips above

export function anomalyFor(id: string): Anomaly | null {
  const slot = hashId(id) % SHARE
  return slot < ANOMALIES.length ? ANOMALIES[slot]! : null
}
