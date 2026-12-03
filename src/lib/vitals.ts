/** Measurement definitions shared by registration, patient details and the demo data-quality checks.
 *  `hard` is physiologically implausible (blocks registration). `usual` is the range clinicians expect;
 *  outside it we only ask the user to double-check. Entered values are never changed. */
export interface VitalSpec {
  key: 'Heart_Rate_bpm' | 'Systolic_BP_mmHg' | 'Diastolic_BP_mmHg' | 'Respiratory_Rate_per_min' | 'SpO2_percent' | 'Temperature_C' | 'Pain_Score_0_10' | 'GCS_3_15'
  label: string
  short: string
  unit: string
  hard: [number, number]
  usual: [number, number]
  integer: boolean
  step: string
}

export const VITALS: VitalSpec[] = [
  { key: 'Heart_Rate_bpm', label: 'Heart rate', short: 'HR', unit: 'bpm', hard: [20, 300], usual: [40, 130], integer: true, step: '1' },
  { key: 'Systolic_BP_mmHg', label: 'Systolic blood pressure', short: 'SBP', unit: 'mmHg', hard: [40, 300], usual: [90, 180], integer: true, step: '1' },
  { key: 'Diastolic_BP_mmHg', label: 'Diastolic blood pressure', short: 'DBP', unit: 'mmHg', hard: [20, 200], usual: [50, 110], integer: true, step: '1' },
  { key: 'Respiratory_Rate_per_min', label: 'Respiratory rate', short: 'RR', unit: '/min', hard: [4, 80], usual: [10, 24], integer: true, step: '1' },
  { key: 'SpO2_percent', label: 'Oxygen saturation', short: 'SpO₂', unit: '%', hard: [30, 100], usual: [92, 100], integer: true, step: '1' },
  { key: 'Temperature_C', label: 'Temperature', short: 'Temp', unit: '°C', hard: [25, 45], usual: [35, 38.5], integer: false, step: '0.1' },
  { key: 'Pain_Score_0_10', label: 'Pain score', short: 'Pain', unit: '/ 10', hard: [0, 10], usual: [0, 10], integer: true, step: '1' },
  { key: 'GCS_3_15', label: 'Glasgow Coma Scale', short: 'GCS', unit: '/ 15', hard: [3, 15], usual: [13, 15], integer: true, step: '1' },
]

export const VITAL_BY_KEY = Object.fromEntries(VITALS.map((v) => [v.key, v])) as Record<VitalSpec['key'], VitalSpec>


export function formatVital(spec: VitalSpec, value: number | null | undefined): string {
  if (value == null || Number.isNaN(value)) return 'Not recorded'
  return `${value} ${spec.unit}`
}
