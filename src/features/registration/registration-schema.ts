import { demoNow } from '@/data/mock/demo-clock'
import { z } from 'zod'
import { DATASET_LISTS } from '@/data/mock'

/** Registration only checks that something sensible was typed. Whether a number is plausible is decided by the
 *  central validator (`lib/validation.ts`), which flags it for staff instead of blocking or rewriting it.
 *  An empty vital sign is allowed: it is recorded as Missing and flagged. */
const vital = () => z.union([z.number(), z.nan()]).transform((v): number | null => (Number.isNaN(v) ? null : v))

const name = (label: string) => z.string().trim().min(1, `Enter the ${label}.`).max(50, 'Use 50 characters or fewer.').regex(/^[\p{L} .'-]+$/u, 'Use letters only.')

export const GENDERS = ['Male', 'Female', 'Other', 'Not Recorded'] as const
export const EXCLUSIVE_HISTORY = ['None reported', 'Not recorded']

export const registrationSchema = z
  .object({
    patientId: z.string().trim().min(1, 'Enter a patient ID.').regex(/^[A-Za-z0-9-]{4,20}$/, 'Use 4 to 20 letters, numbers or dashes.'),
    firstName: name('first name'),
    lastName: name('last name'),
    age: z.number({ error: 'Enter the age in years. Enter 0 for a baby under one year.' }),
    dob: z.string().min(1, 'Enter the date of birth.').refine((v) => !Number.isNaN(Date.parse(v)), 'Enter a valid date.').refine((v) => Date.parse(v) <= Date.now(), 'Date of birth cannot be in the future.'),
    gender: z.enum(GENDERS, { error: 'Choose a gender, or Not Recorded.' }),
    contact: z.string().trim().min(1, 'Enter a contact number.').regex(/^[+0-9][0-9 -]{6,17}$/, 'Enter a phone number such as 0300-5550000.'),
    emergencyContact: z.string().trim().min(5, 'Enter the name and phone number of an emergency contact.').max(120, 'Use 120 characters or fewer.'),
    address: z.string().trim().min(5, 'Enter the home address.').max(200, 'Use 200 characters or fewer.'),

    arrivalMode: z.string({ error: 'Choose how the patient arrived.' }).refine((v) => DATASET_LISTS.arrivalModes.includes(v), 'Choose how the patient arrived.'),
    arrivalAt: z.string().min(1, 'Enter the arrival date and time.').refine((v) => Date.parse(v) <= demoNow() + 5 * 60_000, 'Arrival time cannot be in the future.'),
    chiefComplaint: z.string({ error: 'Choose a chief complaint.' }).refine((v) => DATASET_LISTS.complaints.includes(v), 'Choose a chief complaint from the list.'),
    medicalHistory: z.array(z.string()).min(1, 'Choose at least one option, or None reported.'),
    allergies: z.string().trim().min(1, 'Write "None known" if the patient has no known allergies.').max(200, 'Use 200 characters or fewer.'),
    existingConditions: z.string().trim().max(300, 'Use 300 characters or fewer.').optional(),

    Heart_Rate_bpm: vital(),
    Systolic_BP_mmHg: vital(),
    Diastolic_BP_mmHg: vital(),
    Respiratory_Rate_per_min: vital(),
    SpO2_percent: vital(),
    Temperature_C: vital(),
    Pain_Score_0_10: vital(),
    GCS_3_15: vital(),
  })

export type RegistrationInput = z.input<typeof registrationSchema>
export type RegistrationOutput = z.output<typeof registrationSchema>

export function toLocalInput(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`
}

export const DRAFT_KEY = 'triagelink-registration-draft'
