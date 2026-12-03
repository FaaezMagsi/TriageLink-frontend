import { useState, type FormEvent, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { Controller, useForm, useWatch, type FieldErrors } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Check, CircleAlert, Info, LoaderCircle, TriangleAlert } from 'lucide-react'
import { Page } from '@/components/layout/PageContainer'
import { Button, Card, Checkbox, Field, Input, Modal, PageHeader, PrimaryButton, Select, Textarea, SimulatedBadge } from '@/components/ui'
import { DATASET_LISTS, useDemoData } from '@/data/mock'
import { VITALS, formatVital, type VitalSpec } from '@/lib/vitals'
import { FIELD_BY_KEY, validateEntered, validateField } from '@/lib/validation'
import { CategoryBadge } from '@/components/validation/badges'
import { formatClock } from '@/lib/time'
import { ROUTES } from '@/app/routes'
import { haptic } from '@/lib/haptics'
import { cn } from '@/lib/cn'
import { StepProgress } from './StepProgress'
import { DRAFT_KEY, EXCLUSIVE_HISTORY, GENDERS, registrationSchema, toLocalInput, type RegistrationInput, type RegistrationOutput } from './registration-schema'

interface Draft { savedAt: number; values: Partial<RegistrationInput> }

function readDraft(): Draft | null {
  try {
    const raw = localStorage.getItem(DRAFT_KEY)
    if (!raw) return null
    const d = JSON.parse(raw) as Draft
    const values = Object.fromEntries(Object.entries(d.values).filter(([, v]) => v !== null)) as Partial<RegistrationInput>
    return { savedAt: d.savedAt, values }
  } catch { return null }
}

const STEPS = [
  { id: 'patient', label: 'Patient information', short: 'Patient' },
  { id: 'arrival', label: 'Emergency arrival', short: 'Arrival' },
  { id: 'assessment', label: 'Initial assessment', short: 'Assessment' },
] as const

/** Which fields each step owns, so a step can be checked on its own. */
const STEP_FIELDS: (keyof RegistrationInput)[][] = [
  ['patientId', 'firstName', 'lastName', 'age', 'dob', 'gender', 'contact', 'emergencyContact', 'address'],
  ['arrivalMode', 'arrivalAt', 'chiefComplaint', 'medicalHistory', 'allergies', 'existingConditions'],
  VITALS.map((v) => v.key),
]

/** Which way the shown step arrived: nothing on first load, then from the side being headed to. */
type Direction = '' | 'step-forward' | 'step-back'

/** All three sections stay in the page and only one is shown, so nothing typed is ever lost between steps. */
function Section({ index, current, from, title, description, children }: { index: number; current: number; from: Direction; title: string; description: string; children: ReactNode }) {
  const { id } = STEPS[index]!
  return (
    <section id={id} aria-labelledby={`${id}-h`} hidden={index !== current} className={from}>
      <Card padding="lg">
        <div className="mb-6">
          <h2 id={`${id}-h`} tabIndex={-1} className="text-title3 text-ink outline-none">{title}</h2>
          <p className="mt-1 text-callout text-muted">{description}</p>
        </div>
        {children}
      </Card>
    </section>
  )
}

const IssueNote = ({ category, children }: { category: Parameters<typeof CategoryBadge>[0]['category']; children: ReactNode }) => (
  <div className="-mt-1 flex flex-col items-start gap-1.5 pl-1" role="status"><CategoryBadge category={category} /><p className="text-footnote text-ink-2">{children} It will be saved exactly as entered and marked unverified.</p></div>
)

const Warn = ({ children }: { children: ReactNode }) => (
  <p className="-mt-1 flex items-start gap-2 pl-1 text-footnote text-ink-2"><TriangleAlert className="mt-0.5 size-4 shrink-0 text-mod" aria-hidden="true" />{children}</p>
)

export function RegistrationForm() {
  const navigate = useNavigate()
  const { snapshot } = useDemoData()
  const [draft, setDraft] = useState<Draft | null>(readDraft)
  const [draftNotice, setDraftNotice] = useState<string | null>(() => { const d = readDraft(); return d ? `Draft restored from ${formatClock(d.savedAt)}. It is stored only in this browser.` : null })
  const [invalid, setInvalid] = useState(0)
  const [step, setStep] = useState(0)
  const [from, setFrom] = useState<Direction>('')
  const [pending, setPending] = useState<RegistrationOutput | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [confirmed, setConfirmed] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [done, setDone] = useState<RegistrationOutput | null>(null)

  const nextId = `DEMO-${String(snapshot.encounters.length + 1).padStart(4, '0')}`
  const blank: Partial<RegistrationInput> = { patientId: nextId, arrivalAt: toLocalInput(new Date(snapshot.now)), allergies: '', existingConditions: '', medicalHistory: [] }

  const { register, handleSubmit, control, getValues, reset, setFocus, trigger, getFieldState, formState: { errors, isDirty } } = useForm<RegistrationInput, unknown, RegistrationOutput>({
    resolver: zodResolver(registrationSchema),
    defaultValues: { ...blank, ...(draft?.values ?? {}) },
    mode: 'onTouched',
    shouldFocusError: false, // a field on a hidden step cannot take focus, so the step is opened first
  })
  const values = useWatch({ control })

  const saveDraft = () => {
    const savedAt = Date.now()
    try { localStorage.setItem(DRAFT_KEY, JSON.stringify({ savedAt, values: getValues() })) } catch { setDraftNotice('Could not save the draft: browser storage is blocked.'); return }
    setDraft({ savedAt, values: getValues() })
    setDraftNotice(`Draft saved at ${formatClock(savedAt)}. It is stored only in this browser, not on a server.`)
  }
  const discardDraft = () => {
    try { localStorage.removeItem(DRAFT_KEY) } catch { /* ignore */ }
    setDraft(null); setDraftNotice(null); setInvalid(0); setFrom(''); setStep(0); reset(blank)
  }

  const onValid = (data: RegistrationOutput) => { setInvalid(0); setSubmitError(null); setPending(data) }
  const showStep = (i: number, focus?: keyof RegistrationInput) => {
    if (i !== step) setFrom(i > step ? 'step-forward' : 'step-back')
    setStep(i)
    window.scrollTo({ top: 0, behavior: 'smooth' })
    window.setTimeout(() => {
      if (focus && focus !== 'medicalHistory') setFocus(focus)
      else document.getElementById(`${STEPS[i]!.id}-h`)?.focus({ preventScroll: true })
    }, 60)
  }
  /** Going back is always free. Going forward checks every step on the way and stops at the first that needs attention. */
  const goTo = async (target: number) => {
    for (let i = step; i < target; i++) {
      if (!(await trigger(STEP_FIELDS[i]!))) {
        const bad = STEP_FIELDS[i]!.filter((f) => getFieldState(f).invalid)
        showStep(i, bad[0])
        setInvalid(bad.length)
        return
      }
    }
    setInvalid(0)
    if (target !== step) showStep(target)
  }
  const onInvalid = (errs: FieldErrors<RegistrationInput>) => {
    setInvalid(Object.keys(errs).length)
    const first = STEP_FIELDS.findIndex((fields) => fields.some((f) => errs[f]))
    if (first >= 0) showStep(first, STEP_FIELDS[first]!.find((f) => errs[f]))
  }
  const last = step === STEPS.length - 1
  const onSubmit = (ev: FormEvent<HTMLFormElement>) => {
    if (last) { void handleSubmit(onValid, onInvalid)(ev); return }
    ev.preventDefault() // Enter and "Next" both move one step on
    void goTo(step + 1)
  }

  const confirm = async () => {
    if (!pending) return
    setSubmitting(true); setSubmitError(null)
    await new Promise((r) => setTimeout(r, 900)) // pretend to contact a server
    if (snapshot.encounters.some((e) => e.id.toLowerCase() === pending.patientId.toLowerCase())) {
      setSubmitError(`Patient ID ${pending.patientId} already exists in the demo records. Change the ID and try again.`)
      setSubmitting(false)
      return
    }
    try { localStorage.removeItem(DRAFT_KEY) } catch { /* ignore */ }
    haptic('success')
    setConfirmed(true)
    await new Promise((r) => setTimeout(r, 450)) // long enough to see the tick on the button
    setDraft(null); setDraftNotice(null)
    setDone(pending); setPending(null); setSubmitting(false); setConfirmed(false)
  }

  // Warnings that never block and never change what was typed.
  const ageNum = typeof values.age === 'number' && !Number.isNaN(values.age) ? values.age : null
  const dobMs = values.dob ? Date.parse(values.dob) : NaN
  const ageFromDob = !Number.isNaN(dobMs) && dobMs <= snapshot.now ? Math.floor((snapshot.now - dobMs) / (365.25 * 86_400_000)) : null
  const ageMismatch = ageNum != null && ageFromDob != null && Math.abs(ageFromDob - ageNum) > 1
  const history = values.medicalHistory ?? []
  const live = validateEntered({ age: ageNum, vitals: Object.fromEntries(VITALS.map((v) => [v.key, typeof values[v.key] === 'number' && !Number.isNaN(values[v.key] as number) ? (values[v.key] as number) : null])) as never })
  const ageIssue = ageNum != null ? validateField('Age_Years', ageNum) : null

  const flagged = pending ? validateEntered({ age: pending.age, vitals: Object.fromEntries(VITALS.map((v) => [v.key, pending[v.key]])) as never }) : []
  const doneFlags = done ? validateEntered({ age: done.age, vitals: Object.fromEntries(VITALS.map((v) => [v.key, done[v.key]])) as never }).length : 0

  if (done) {
    return (
      <Page narrow>
        <Card padding="lg" className="text-center">
          <span className="success-mark mx-auto grid size-16 place-items-center rounded-full bg-low-tint text-low"><Check className="tick-draw size-8" aria-hidden="true" /></span>
          <h1 className="mt-5 text-title1 text-ink">Registration submitted</h1>
          <p className="mx-auto mt-2 max-w-md text-body text-muted"><span className="font-semibold text-ink">{done.firstName} {done.lastName}</span> ({done.patientId}) was registered.{doneFlags > 0 && ` ${doneFlags} ${doneFlags === 1 ? 'value was' : 'values were'} flagged and ${doneFlags === 1 ? 'is' : 'are'} unverified.`} A priority suggestion will be offered for clinician review once the ML step is connected.</p>
          <p className="mx-auto mt-4 max-w-md rounded-md bg-sunken px-4 py-3 text-callout text-muted">Demo only: there is no backend, so nothing was saved and this patient will not appear in the list.</p>
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <PrimaryButton onClick={() => { setDone(null); setFrom(''); setStep(0); reset({ ...blank, patientId: `DEMO-${String(snapshot.encounters.length + 2).padStart(4, '0')}` }) }}>Register another patient</PrimaryButton>
            <Button variant="secondary" onClick={() => navigate(ROUTES.patients.path)}>Go to patient list</Button>
          </div>
        </Card>
      </Page>
    )
  }

  const e = errors
  const vitalField = (spec: VitalSpec) => {
    const raw = values[spec.key]
    const num = typeof raw === 'number' && !Number.isNaN(raw) ? raw : null
    const issue = num == null ? null : validateField(spec.key, num)
    const order = num != null && spec.key === 'Diastolic_BP_mmHg' ? live.find((i) => i.field === spec.key && i.category === 'invalid') : null
    const note = issue ?? order
    return (
      <div key={spec.key} className="flex flex-col gap-2">
        <Field label={`${spec.label} (${spec.unit})`} error={e[spec.key]?.message} hint={`Common range ${FIELD_BY_KEY[spec.key].usual[0]} to ${FIELD_BY_KEY[spec.key].usual[1]} ${spec.unit}. Optional: leave empty if not measured.`}>
          {(p) => <Input {...p} type="number" inputMode={spec.integer ? 'numeric' : 'decimal'} step="any" suffix={spec.unit} {...register(spec.key, { valueAsNumber: true })} />}
        </Field>
        {note && !e[spec.key] && <IssueNote category={note.category}>{note.explanation}</IssueNote>}
      </div>
    )
  }
  const group = (title: string, keys: VitalSpec['key'][]) => (
    <div>
      <h3 className="mb-3 text-callout font-semibold text-ink">{title}</h3>
      <div className="grid gap-5 sm:grid-cols-3">{VITALS.filter((v) => keys.includes(v.key)).map(vitalField)}</div>
    </div>
  )


  return (
    <Page narrow>
      <PageHeader title="New registration" description="Register an arriving patient and record the initial assessment." badge={<SimulatedBadge label="Demo, nothing is saved" />} />

      <form onSubmit={onSubmit} noValidate aria-label="Patient registration">
        <div className="flex min-w-0 flex-col gap-6 sm:gap-8">
          <StepProgress steps={STEPS} current={step} onGo={(i) => void goTo(i)} />
          {draftNotice && (
            <div role="status" className="flex flex-wrap items-center justify-between gap-3 rounded-md bg-sunken px-4 py-3 text-callout text-ink-2">
              <span className="flex items-center gap-2"><Info className="size-4 shrink-0 text-muted" aria-hidden="true" />{draftNotice}</span>
              {draft && <Button variant="ghost" size="sm" onClick={discardDraft}>Discard draft</Button>}
            </div>
          )}
          {invalid > 0 && (
            <div role="alert" className="flex items-start gap-3 rounded-md bg-crit-tint px-4 py-3 text-callout text-crit">
              <CircleAlert className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
              <p>{invalid === 1 ? '1 field needs attention.' : `${invalid} fields need attention.`} Nothing has been submitted. Entered values were not changed.</p>
            </div>
          )}

          {/* Clips the sideways slide, so it never makes the page scroll. The padding keeps card shadows whole. */}
          <div className="-mx-4 overflow-x-clip px-4 py-1">
          <Section index={0} current={step} from={from} title="Patient information" description="Who the patient is and how to reach them.">
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Patient ID" error={e.patientId?.message} hint="Filled in for you. You can change it.">{(p) => <Input {...p} autoComplete="off" {...register('patientId')} />}</Field>
              <div className="hidden sm:block" />
              <Field label="First name" error={e.firstName?.message}>{(p) => <Input {...p} autoComplete="off" {...register('firstName')} />}</Field>
              <Field label="Last name" error={e.lastName?.message}>{(p) => <Input {...p} autoComplete="off" {...register('lastName')} />}</Field>
              <div className="flex flex-col gap-2">
                <Field label="Age (years)" error={e.age?.message} hint="Enter 0 for a baby under one year.">{(p) => <Input {...p} type="number" inputMode="decimal" step="any" suffix="years" {...register('age', { valueAsNumber: true })} />}</Field>
                {ageIssue && !e.age && <IssueNote category={ageIssue.category}>{ageIssue.explanation}</IssueNote>}
                {ageMismatch && !e.age && <Warn>The date of birth gives an age of {ageFromDob}. Please check which is right. Neither value has been changed.</Warn>}
              </div>
              <Field label="Date of birth" error={e.dob?.message}>{(p) => <Input {...p} type="date" max={toLocalInput(new Date(snapshot.now)).slice(0, 10)} {...register('dob')} />}</Field>
              <Field label="Gender" error={e.gender?.message}>{(p) => (
                <Select {...p} defaultValue="" {...register('gender')}>
                  <option value="" disabled>Choose…</option>
                  {GENDERS.map((g) => <option key={g} value={g}>{g}</option>)}
                </Select>
              )}</Field>
              <Field label="Contact number" error={e.contact?.message} hint="For example 0300-5550000.">{(p) => <Input {...p} type="tel" inputMode="tel" autoComplete="off" {...register('contact')} />}</Field>
              <div className="sm:col-span-2"><Field label="Emergency contact" error={e.emergencyContact?.message} hint="Name, relationship and phone number.">{(p) => <Input {...p} autoComplete="off" {...register('emergencyContact')} />}</Field></div>
              <div className="sm:col-span-2"><Field label="Address" error={e.address?.message}>{(p) => <Textarea {...p} rows={2} autoComplete="off" {...register('address')} />}</Field></div>
            </div>
          </Section>

          <Section index={1} current={step} from={from} title="Emergency arrival" description="How and why the patient came in.">
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Arrival mode" error={e.arrivalMode?.message}>{(p) => (
                <Select {...p} defaultValue="" {...register('arrivalMode')}>
                  <option value="" disabled>Choose…</option>
                  {DATASET_LISTS.arrivalModes.map((m) => <option key={m} value={m}>{m}</option>)}
                </Select>
              )}</Field>
              <Field label="Arrival date and time" error={e.arrivalAt?.message}>{(p) => <Input {...p} type="datetime-local" {...register('arrivalAt')} />}</Field>
              <div className="sm:col-span-2"><Field label="Chief complaint" error={e.chiefComplaint?.message} hint="The main reason for coming in. The list matches the dataset.">{(p) => (
                <Select {...p} defaultValue="" {...register('chiefComplaint')}>
                  <option value="" disabled>Choose…</option>
                  {DATASET_LISTS.complaints.map((c) => <option key={c} value={c}>{c}</option>)}
                </Select>
              )}</Field></div>

              <div className="sm:col-span-2">
                <Controller control={control} name="medicalHistory" render={({ field }) => (
                  <fieldset aria-describedby="history-msg" aria-invalid={!!e.medicalHistory}>
                    <legend className="pl-1 text-callout font-semibold text-muted">Medical history</legend>
                    <div className="mt-2 grid gap-x-6 sm:grid-cols-2">
                      {DATASET_LISTS.histories.map((h) => {
                        const list = (field.value ?? []) as string[]
                        return (
                          <Checkbox key={h} label={h} checked={list.includes(h)} onChange={(ev) => {
                            const on = ev.target.checked
                            if (EXCLUSIVE_HISTORY.includes(h)) field.onChange(on ? [h] : [])
                            else field.onChange(on ? [...list.filter((x) => !EXCLUSIVE_HISTORY.includes(x)), h] : list.filter((x) => x !== h))
                          }} onBlur={field.onBlur} />
                        )
                      })}
                    </div>
                    <p id="history-msg" className={cn('pl-1 text-footnote', e.medicalHistory ? 'text-crit' : 'text-muted')} role={e.medicalHistory ? 'alert' : undefined}>{e.medicalHistory?.message ?? 'Choose all that apply. "None reported" and "Not recorded" stand alone.'}</p>
                  </fieldset>
                )} />
              </div>
              <div className="sm:col-span-2"><Field label="Known allergies" error={e.allergies?.message} hint='For example "Penicillin". Write "None known" if there are none.'>{(p) => <Input {...p} autoComplete="off" {...register('allergies')} />}</Field></div>
              <div className="sm:col-span-2"><Field label="Existing conditions (optional)" error={e.existingConditions?.message} hint="Anything else worth knowing, in the patient's own words.">{(p) => <Textarea {...p} rows={2} {...register('existingConditions')} />}</Field></div>
            </div>
          </Section>

          <Section index={2} current={step} from={from} title="Initial assessment" description="Measured on arrival. These values are used for the triage suggestion.">
            <div className="mb-6 rounded-md bg-sunken p-4">
              <p className="text-callout font-semibold text-ink">Dataset fields from the sections above</p>
              <dl className="mt-3 grid gap-x-6 gap-y-2 text-footnote sm:grid-cols-2">
                {[
                  ['Age_Years', ageNum != null ? `${ageNum} years` : 'Not entered yet'],
                  ['Gender', values.gender ?? 'Not entered yet'],
                  ['Arrival_Mode', values.arrivalMode || 'Not entered yet'],
                  ['Chief_Complaint', values.chiefComplaint || 'Not entered yet'],
                  ['Medical_History', history.length ? history.join('; ') : 'Not entered yet'],
                ].map(([k, v]) => <div key={k} className="flex flex-col"><dt className="num font-mono text-muted">{k}</dt><dd className="font-medium text-ink">{v}</dd></div>)}
              </dl>
            </div>
            <div className="flex flex-col gap-8">
              {group('Circulation', ['Heart_Rate_bpm', 'Systolic_BP_mmHg', 'Diastolic_BP_mmHg'])}
              {group('Breathing', ['Respiratory_Rate_per_min', 'SpO2_percent'])}
              {group('General', ['Temperature_C', 'Pain_Score_0_10', 'GCS_3_15'])}
            </div>
            <p className="mt-6 flex items-start gap-2 text-footnote text-muted"><Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />Diagnosis, test results and discharge details are recorded later, after assessment. They are never used for the initial triage suggestion.</p>
          </Section>
          </div>

          <div className="sticky bottom-tabbar z-10 -mx-4 border-t border-line glass-bar px-4 py-4 sm:mx-0 sm:rounded-xl sm:border sm:px-6">
            <div className="flex flex-col-reverse items-stretch gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-footnote text-muted" aria-live="polite">{draft ? `Draft saved at ${formatClock(draft.savedAt)}` : isDirty ? 'Unsaved changes' : 'Nothing entered yet'}</p>
              <div className="flex gap-2 sm:gap-3">
                {step > 0 && <Button variant="secondary" onClick={() => void goTo(step - 1)}>Back</Button>}
                <Button variant="secondary" className="whitespace-nowrap" onClick={saveDraft}>Save draft</Button>
                <PrimaryButton type="submit" className="flex-1 whitespace-nowrap">{last ? 'Submit' : 'Next'}</PrimaryButton>
              </div>
            </div>
          </div>
        </div>
      </form>

      <Modal
        open={!!pending}
        onClose={() => { if (!submitting) { setPending(null); setSubmitError(null) } }}
        title="Confirm registration"
        description="Please check these details. Values are saved exactly as entered and never corrected for you."
        footer={
          <>
            <Button variant="secondary" onClick={() => { setPending(null); if (submitError) setTimeout(() => setFocus('patientId'), 50); setSubmitError(null) }} disabled={submitting}>{submitError ? 'Edit patient ID' : 'Go back and edit'}</Button>
            {!submitError && <PrimaryButton onClick={confirm} loading={submitting} success={confirmed}>{confirmed ? 'Registered' : submitting ? 'Submitting…' : 'Confirm registration'}</PrimaryButton>}
          </>
        }
      >
        {pending && (
          <div className="flex flex-col gap-4">
            {submitError && <div role="alert" className="flex items-start gap-3 rounded-md bg-crit-tint px-4 py-3 text-callout text-crit"><CircleAlert className="mt-0.5 size-5 shrink-0" aria-hidden="true" /><p>{submitError}</p></div>}
            <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-callout">
              <dt className="text-muted">Patient</dt><dd className="font-medium text-ink">{pending.firstName} {pending.lastName} · {pending.patientId}</dd>
              <dt className="text-muted">Age, gender</dt><dd className="font-medium text-ink">{pending.age} years · {pending.gender}</dd>
              <dt className="text-muted">Arrival</dt><dd className="font-medium text-ink">{pending.arrivalMode}, {pending.arrivalAt.replace('T', ' ')}</dd>
              <dt className="text-muted">Complaint</dt><dd className="font-medium text-ink">{pending.chiefComplaint}</dd>
              {VITALS.map((v) => <div key={v.key} className="contents"><dt className="text-muted">{v.short}</dt><dd className="num font-medium text-ink">{formatVital(v, pending[v.key])}</dd></div>)}
            </dl>
            {flagged.length > 0 && (
              <div className="flex flex-col gap-3 rounded-md bg-mod-tint px-4 py-3 text-footnote text-ink" role="status">
                <p className="flex items-start gap-2 text-callout font-semibold"><TriangleAlert className="mt-0.5 size-4 shrink-0 text-mod" aria-hidden="true" />{flagged.length} {flagged.length === 1 ? 'value is' : 'values are'} flagged</p>
                <ul className="flex flex-col gap-2">{flagged.map((i) => <li key={i.field} className="flex flex-wrap items-center gap-2"><span className="num font-medium">{i.label}: {i.original == null ? 'not recorded' : `${i.original} ${i.unit}`}</span><CategoryBadge category={i.category} className="px-2.5 py-0.5" /></li>)}</ul>
                <p>They will be saved exactly as entered, marked unverified, and sent to staff for verification. The priority suggestion is held until values that could be wrong are confirmed. Nothing is corrected for you.</p>
              </div>
            )}
            {submitting && !confirmed && <p className="flex items-center gap-2 text-footnote text-muted"><LoaderCircle className="size-4 animate-spin" aria-hidden="true" />Contacting the demo service…</p>}
          </div>
        )}
      </Modal>
    </Page>
  )
}
