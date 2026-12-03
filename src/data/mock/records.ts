import type { Severity } from '@/types/triage'
import { VITALS, type VitalSpec } from '@/lib/vitals'
import type { Entered } from '@/lib/validation'
import { anomalyFor, hashId } from './anomalies'
import { DOCTORS, FIRST_NAMES } from './names'
import { TEMPLATES, mulberry32 } from './generator'
import type { DischargeMode, Encounter } from './types'

/** Everything the patient screens show beyond the queue row. All fictional, all derived from the encounter id,
 *  so the same patient always looks the same. Nothing here is a real person or a stored record. */

const DAY = 86_400_000

const pick = <T,>(list: T[], r: number): T => list[Math.min(list.length - 1, Math.floor(r * list.length))]!

export interface ClinicalNote { id: string; at: number; author: string; role: string; text: string }

export type StepState = 'done' | 'current' | 'upcoming' | 'skipped'
export interface TimelineStep { key: string; label: string; at: number | null; state: StepState; note?: string }

export interface Investigation { key: string; label: string; ordered: boolean | null; result: string | null }
export interface PostAssessment {
  recorded: boolean
  diagnosis: string | null
  summary: string | null
  treatment: string | null
  doctor: { name: string; role: string; regNo: string } | null
  dischargeMode: DischargeMode | null
  dischargeTime: number | null
  followUp: string | null
  investigations: Investigation[]
}

export interface PatientRecord {
  encounter: Encounter
  firstName: string
  lastName: string
  dob: number
  contact: string
  emergencyContact: string
  address: string
  arrivalMode: string
  medicalHistory: string
  allergies: string
  existingConditions: string
  vitals: Record<VitalSpec['key'], number | null>
  notes: ClinicalNote[]
  timeline: TimelineStep[]
  post: PostAssessment
}

const DIAGNOSIS: Record<string, [string, string]> = {
  'Chest pain': ['Chest pain, cause under evaluation', 'Monitored and assessed with an ECG; observed before a decision.'],
  'Shortness of breath': ['Acute breathlessness', 'Oxygen support and nebulisation given; response monitored.'],
  'Road traffic accident': ['Multiple injuries after a road traffic accident', 'Primary survey and imaging; injuries reviewed by the team.'],
  'Severe bleeding': ['Haemorrhage requiring control', 'Bleeding controlled, fluids started and blood requested.'],
  'Stroke-like symptoms (weakness / speech)': ['Suspected stroke, work-up in progress', 'Neurological checks and urgent imaging requested.'],
  'Altered consciousness': ['Altered level of consciousness', 'Airway and glucose checked; cause being investigated.'],
  'Diabetic emergency (high / low sugar)': ['Blood sugar emergency', 'Glucose corrected and monitored.'],
  'Asthma / wheeze': ['Acute asthma episode', 'Nebulised bronchodilators given with good response.'],
  Fever: ['Febrile illness', 'Examined, investigated and given supportive treatment.'],
  Headache: ['Headache, no red flags found', 'Examined, pain relief given, advice explained.'],
  'Fall injury': ['Soft-tissue injury after a fall', 'Examined, imaging where needed, pain relief given.'],
  'Burn injury': ['Burn injury', 'Cooled, dressed and pain relief given.'],
  'Vomiting / diarrhea': ['Acute gastroenteritis', 'Rehydrated and observed until able to drink.'],
  'Back pain': ['Mechanical back pain', 'Examined, pain relief and activity advice given.'],
  'Cough / cold symptoms': ['Upper respiratory infection', 'Examined and symptomatic treatment advised.'],
  'Minor laceration / wound': ['Minor wound', 'Cleaned and closed; tetanus status checked.'],
  'Animal bite': ['Animal bite wound', 'Wound cleaned; post-exposure plan discussed.'],
  'Dizziness / syncope': ['Dizziness, cause under evaluation', 'Observed with an ECG and blood tests.'],
  'Allergic reaction / rash': ['Allergic reaction', 'Antihistamine given and observed.'],
}

const TREATMENT: Record<Severity, string> = {
  Critical: 'Resuscitation-room care, close monitoring and specialist review.',
  High: 'Urgent treatment in the acute area with regular reassessment.',
  Moderate: 'Treatment and tests in the acute area, then reassessment.',
  Low: 'Examination and simple treatment, with advice to take home.',
}

const FOLLOW_UP: Record<DischargeMode, string> = {
  Home: 'Return if symptoms worsen. Review with the family doctor in 3 to 5 days.',
  Admitted: 'Continue care on the ward. Review by the admitting team.',
  Transferred: 'Handover given to the receiving hospital. Records sent with the patient.',
}

const INVESTIGATIONS: { key: string; label: string; always?: boolean; minRank: number; normal: string; abnormal: string }[] = [
  { key: 'cbc', label: 'CBC', minRank: 1, normal: 'Within the expected range', abnormal: 'Mildly raised white cell count' },
  { key: 'uce', label: 'UCE (urea, creatinine, electrolytes)', minRank: 1, normal: 'Within the expected range', abnormal: 'Slightly low potassium' },
  { key: 'liver', label: 'Liver-related tests', minRank: 2, normal: 'Within the expected range', abnormal: 'Mildly raised enzymes' },
  { key: 'ultrasound', label: 'Ultrasound', minRank: 2, normal: 'No abnormality seen', abnormal: 'Small amount of free fluid' },
  { key: 'xray', label: 'X-ray', minRank: 1, normal: 'No acute abnormality', abnormal: 'Findings reported, see radiology note' },
  { key: 'ct', label: 'CT', minRank: 3, normal: 'No acute abnormality', abnormal: 'Findings reported, see radiology note' },
  { key: 'mri', label: 'MRI', minRank: 4, normal: 'No acute abnormality', abnormal: 'Findings reported, see radiology note' },
  { key: 'urinestool', label: 'Urine / stool investigations', minRank: 2, normal: 'No growth, no abnormality', abnormal: 'Trace protein in urine' },
]
const RANK: Record<Severity, number> = { Low: 0, Moderate: 1, High: 2, Critical: 3 }

function buildTimeline(e: Encounter): TimelineStep[] {
  // Someone who has only just arrived may still be waiting to be triaged.
  const triaged = e.times.triagedAt <= e.asOf
  const idx = e.status === 'Waiting' ? (triaged ? 2 : 1) : e.status === 'In assessment' || e.status === 'In treatment' ? 3 : e.status === 'Observation' ? 4 : 5
  const done = e.status === 'Discharged'
  const finalLabel = done ? (e.outcome === 'Home' ? 'DISCHARGED' : e.outcome.toUpperCase()) : 'DISCHARGED / ADMITTED / TRANSFERRED'
  const skipObs = done && e.times.observationAt == null
  const steps: { key: string; label: string; at: number | null; note?: string }[] = [
    { key: 'registered', label: 'REGISTERED', at: e.arrivedAt },
    { key: 'triaged', label: 'TRIAGED', at: triaged ? e.times.triagedAt : null },
    { key: 'waiting', label: 'WAITING', at: triaged ? e.times.triagedAt : null },
    { key: 'treatment', label: 'IN_TREATMENT', at: e.times.treatmentAt, note: e.status === 'In assessment' ? 'Assessment in progress' : undefined },
    { key: 'observation', label: 'OBSERVATION', at: e.times.observationAt, note: skipObs ? 'Not needed' : undefined },
    { key: 'end', label: finalLabel, at: done ? e.times.endAt : null },
  ]
  return steps.map((s, i): TimelineStep => {
    if (s.key === 'observation' && skipObs) return { ...s, at: null, state: 'skipped' }
    const state: StepState = i < idx ? 'done' : i === idx ? (done && i === 5 ? 'done' : 'current') : 'upcoming'
    return { ...s, at: state === 'upcoming' ? null : s.at, state }
  })
}

/** The values exactly as they were entered at registration (cheap, no other record details). */
export function getEntered(e: Encounter): Entered {
  const tpl = TEMPLATES[e.tpl]!
  const vitals = Object.fromEntries(VITALS.map((v) => [v.key, (tpl[v.key] as number | null) ?? null])) as Entered['vitals']
  const slip = anomalyFor(e.id)?.entered ?? {}
  for (const v of VITALS) if (v.key in slip) vitals[v.key] = slip[v.key] ?? null
  return { age: e.age, vitals }
}

export function buildRecord(e: Encounter): PatientRecord {
  const rnd = mulberry32(hashId(e.id))
  const tpl = TEMPLATES[e.tpl]!
  const [firstName = '', ...rest] = e.name.split(' ')
  const lastName = rest.join(' ')
  const phone = () => `0300-555${String(Math.floor(rnd() * 10000)).padStart(4, '0')}`
  const history = tpl.Medical_History ?? 'Not recorded'
  const vitals = getEntered(e).vitals

  const registeredAfter = e.status !== 'Waiting'
  const notes: ClinicalNote[] = [
    { id: 'n1', at: e.times.triagedAt, author: 'Triage nurse (demo)', role: 'Nurse', text: `Arrived by ${tpl.Arrival_Mode.toLowerCase()} with ${e.complaint.toLowerCase()}. Vital signs recorded at arrival.${e.flag ? ` ${e.flag} noted and reported to the doctor.` : ''}` },
  ]
  if (registeredAfter && e.doctor) notes.push({ id: 'n2', at: e.times.treatmentAt, author: e.doctor, role: 'Emergency physician', text: 'Seen and examined. Plan discussed with the patient. Investigations requested as needed.' })
  if (e.status === 'Observation' || (e.status === 'Discharged' && e.times.observationAt != null)) notes.push({ id: 'n3', at: e.times.observationAt ?? e.arrivedAt, author: 'Ward nurse (demo)', role: 'Nurse', text: 'Settled and under observation. Observations stable at last check.' })
  if (e.status === 'Discharged') notes.push({ id: 'n4', at: e.times.endAt, author: e.doctor ?? 'Doctor', role: 'Emergency physician', text: e.outcome === 'Home' ? 'Fit for discharge. Advice and warning signs explained.' : e.outcome === 'Admitted' ? 'Admitted for further care. Handover given.' : 'Transferred for specialist care. Handover given.' })

  const [dx, summary] = DIAGNOSIS[e.complaint] ?? ['Not specified', 'Assessed and treated.']
  const done = e.status === 'Discharged'
  const rank = RANK[e.priority]
  const post: PostAssessment = {
    recorded: done,
    diagnosis: done ? dx : null,
    summary: done ? summary : null,
    treatment: done ? TREATMENT[e.priority] : null,
    doctor: e.doctor ? { name: e.doctor, role: 'Emergency physician', regNo: `DEMO-${String(1000 + (hashId(e.doctor) % 9000))}` } : null,
    dischargeMode: done ? e.outcome : null,
    dischargeTime: done ? e.times.endAt : null,
    followUp: done ? FOLLOW_UP[e.outcome] : null,
    investigations: INVESTIGATIONS.map((inv): Investigation => {
      if (!done) return { key: inv.key, label: inv.label, ordered: null, result: null }
      const ordered = rank >= inv.minRank - 1 && rnd() < 0.35 + 0.2 * rank
      return { key: inv.key, label: inv.label, ordered, result: ordered ? (rnd() < 0.3 + 0.1 * rank ? inv.abnormal : inv.normal) : null }
    }),
  }

  const relation = pick(['Spouse', 'Parent', 'Sibling', 'Child', 'Friend'], rnd())
  return {
    encounter: e,
    firstName,
    lastName,
    dob: e.arrivedAt - (e.age + rnd() * 0.98) * 365.25 * DAY,
    contact: phone(),
    emergencyContact: `${pick(FIRST_NAMES, rnd())} ${lastName} (${relation}), ${phone()}`,
    address: `House ${1 + Math.floor(rnd() * 240)}, Street ${1 + Math.floor(rnd() * 30)}, ${pick(['Gulshan-e-Iqbal', 'North Nazimabad', 'Korangi', 'Malir', 'Clifton', 'Saddar', 'Landhi', 'Gulistan-e-Jauhar'], rnd())}, Karachi`,
    arrivalMode: tpl.Arrival_Mode,
    medicalHistory: history,
    allergies: pick(['None known', 'None known', 'None known', 'Penicillin', 'Sulfa drugs', 'Dust and pollen', 'Peanuts', 'Aspirin'], rnd()),
    existingConditions: history === 'None reported' || history === 'Not recorded' ? history : history.split('; ').join(', '),
    vitals,
    notes: notes.filter((n) => n.at <= e.asOf).sort((a, b) => b.at - a.at),
    timeline: buildTimeline(e),
    post,
  }
}

export const DOCTOR_NAMES = DOCTORS
