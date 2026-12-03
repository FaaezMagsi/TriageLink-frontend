/** Domain types shared across the app. Field names mirror the dataset columns. */

export const SEVERITIES = ['Low', 'Moderate', 'High', 'Critical'] as const
export type Severity = (typeof SEVERITIES)[number]

export type FlagLevel = 'error' | 'warn' | 'miss' | 'info' | 'ok'

export type ArrivalMode = 'Walk-in' | 'Ambulance' | 'Referred' | 'Other'
export type Gender = 'Male' | 'Female' | 'Other' | 'Not Recorded'

/** The 14 model-eligible input fields (allow-list from the EDA). Post-assessment fields are never inputs. */
export interface TriageInput {
  Age_Years: number | null
  Gender: Gender
  Arrival_Mode: ArrivalMode
  Chief_Complaint: string
  Medical_History: string | null
  Symptom_Onset_Hours: number | null
  Heart_Rate_bpm: number | null
  Systolic_BP_mmHg: number | null
  Diastolic_BP_mmHg: number | null
  Respiratory_Rate_per_min: number | null
  SpO2_percent: number | null
  Temperature_C: number | null
  Pain_Score_0_10: number | null
  GCS_3_15: number | null
}

export interface QueuePatient extends TriageInput {
  Encounter_ID: string
  /** Experimental synthetic label from the dataset. Not a clinical decision. */
  label: Severity
}
