import { useState } from 'react'
import { Button, Checkbox, Field, Input, Modal, PrimaryButton, Select, Textarea } from '@/components/ui'
import { ACTIVATION_REASONS, AUTHORIZED_STAFF } from '@/data/mock/mci-sim'
import { CURRENT_STAFF } from '@/data/mock/issues'
import type { ActivationInput } from './mci-context'

const WORD = 'ACTIVATE'

/** Two steps: describe the incident, then review and explicitly confirm. Nothing activates until step 2 is confirmed. */
export function ActivationModal({ open, onClose, onActivate }: { open: boolean; onClose: () => void; onActivate: (i: ActivationInput) => void }) {
  const [step, setStep] = useState<1 | 2>(1)
  const [f, setF] = useState({ name: '', location: '', description: '', reason: '', staff: '' })
  const [tried, setTried] = useState(false)
  const [ack, setAck] = useState(false)
  const [word, setWord] = useState('')
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF((x) => ({ ...x, [k]: e.target.value }))
  const err = (k: keyof typeof f, min = 1) => (tried && f[k].trim().length < min ? 'Required' : undefined)
  const staff = AUTHORIZED_STAFF.find((s) => s.name === f.staff)
  const valid = f.name.trim().length >= 3 && f.location.trim().length >= 3 && f.description.trim().length >= 10 && !!f.reason && !!staff
  const close = () => { setStep(1); setTried(false); setAck(false); setWord(''); setF({ name: '', location: '', description: '', reason: '', staff: '' }); onClose() }
  const ready = ack && word.trim() === WORD

  return (
    <Modal open={open} onClose={close} title={step === 1 ? 'Activate MCI: incident details' : 'Activate MCI: confirm'}
      description={step === 1 ? 'Step 1 of 2. Nothing is activated yet. This is a simulated exercise with fictional casualties.' : 'Step 2 of 2. Read the summary, then confirm. Activation is recorded with your name.'}
      footer={step === 1
        ? <><Button variant="secondary" onClick={close}>Cancel</Button><PrimaryButton onClick={() => { setTried(true); if (valid) setStep(2) }}>Review activation</PrimaryButton></>
        : <><Button variant="secondary" onClick={() => setStep(1)}>Back</Button><PrimaryButton disabled={!ready} onClick={() => { onActivate({ name: f.name.trim(), location: f.location.trim(), description: f.description.trim(), reason: f.reason, authorizedBy: staff!, confirmedBy: CURRENT_STAFF }); close() }}>Activate MCI now</PrimaryButton></>}>
      {step === 1 ? (
        <div className="space-y-4">
          <Field label="Incident name" error={err('name', 3)}>{(p) => <Input {...p} value={f.name} onChange={set('name')} placeholder="Example: Highway collision exercise" />}</Field>
          <Field label="Location" error={err('location', 3)}>{(p) => <Input {...p} value={f.location} onChange={set('location')} placeholder="Example: National Highway, near the toll plaza" />}</Field>
          <Field label="Description" hint="At least 10 characters." error={err('description', 10)}>{(p) => <Textarea {...p} rows={3} value={f.description} onChange={set('description')} />}</Field>
          <Field label="Activation reason" error={tried && !f.reason ? 'Choose a reason' : undefined}>{(p) => <Select {...p} value={f.reason} onChange={set('reason')}><option value="">Choose a reason</option>{ACTIVATION_REASONS.map((r) => <option key={r}>{r}</option>)}</Select>}</Field>
          <Field label="Authorised by" hint="The person with authority to declare MCI. You choose; the system does not decide." error={tried && !f.staff ? 'Choose who authorised this' : undefined}>{(p) => <Select {...p} value={f.staff} onChange={set('staff')}><option value="">Choose a person</option>{AUTHORIZED_STAFF.map((s) => <option key={s.name} value={s.name}>{s.name}, {s.role}</option>)}</Select>}</Field>
        </div>
      ) : (
        <div className="space-y-5">
          <dl className="grid grid-cols-1 gap-3 rounded-xl bg-sunken p-4 text-callout sm:grid-cols-2">
            {[['Incident', f.name], ['Location', f.location], ['Reason', f.reason], ['Authorised by', `${staff?.name}, ${staff?.role}`], ['Activated by', CURRENT_STAFF]].map(([k, v]) => <div key={k} className="min-w-0"><dt className="text-footnote text-muted">{k}</dt><dd className="break-words font-medium text-ink">{v}</dd></div>)}
            <div className="sm:col-span-2"><dt className="text-footnote text-muted">Description</dt><dd className="break-words text-ink">{f.description}</dd></div>
          </dl>
          <p className="text-callout text-ink-2">Activating starts a simulated exercise with 40 fictional casualties arriving over about 90 minutes. No real alerts are sent and no real patient is affected.</p>
          <Checkbox label="I confirm that the person named above has authorised this activation." checked={ack} onChange={(e) => setAck(e.target.checked)} />
          <Field label={`Type ${WORD} to confirm`}>{(p) => <Input {...p} value={word} onChange={(e) => setWord(e.target.value)} autoComplete="off" />}</Field>
        </div>
      )}
    </Modal>
  )
}
