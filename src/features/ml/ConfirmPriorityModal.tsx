import { useState } from 'react'
import { Button, Field, Modal, PrimaryButton, SeverityBadge, Textarea } from '@/components/ui'
import { SEVERITIES, type Severity } from '@/types/triage'
import { ML_STATE_META, type MlAssessment } from '@/lib/ml'
import { cn } from '@/lib/cn'

interface Props { ml: MlAssessment; onClose: () => void; onConfirm: (p: Severity, note?: string) => void }

/** The clinician picks the priority themselves. Nothing is preselected, so confirming is always a deliberate choice. */
export function ConfirmPriorityModal({ ml, onClose, onConfirm }: Props) {
  const [pick, setPick] = useState<Severity | null>(null)
  const [note, setNote] = useState('')
  const [tried, setTried] = useState(false)
  const hasMl = ml.predicted != null
  const needNote = pick != null && (!hasMl || pick !== ml.predicted || ml.state === 'low-confidence' || ml.state === 'unverified')
  const noteError = tried && needNote && note.trim().length < 5 ? (hasMl && pick !== ml.predicted ? 'Say why you chose a different priority from the ML category.' : 'Add a short reason for this decision.') : undefined

  const submit = () => {
    setTried(true)
    if (!pick || (needNote && note.trim().length < 5)) return
    onConfirm(pick, note.trim() || undefined)
  }

  return (
    <Modal open onClose={onClose} title="Confirm priority" description="You are setting the clinical priority. This is your decision, separate from the ML category."
      footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><PrimaryButton onClick={submit}>Confirm priority</PrimaryButton></>}>
      <div className="flex flex-col gap-5">
        <p className="rounded-md bg-sunken px-4 py-3 text-callout text-ink-2">
          {hasMl ? <>ML category (simulated): <span className="font-semibold text-ink">{ml.predicted}</span>. It is not preselected.</> : <>No ML category is available ({ML_STATE_META[ml.state].label.toLowerCase()}). You can still set the priority yourself.</>}
        </p>
        {ml.blocking > 0 && <p className="rounded-md bg-mod-tint px-4 py-3 text-callout text-ink">Some inputs are unconfirmed. Check the values before relying on this decision.</p>}
        <fieldset>
          <legend className="pl-1 text-callout font-semibold text-muted">Clinician-confirmed priority</legend>
          <div className="mt-2 grid grid-cols-2 gap-3">
            {[...SEVERITIES].reverse().map((s) => (
              <label key={s} className={cn('flex min-h-14 cursor-pointer items-center gap-3 rounded-md border-2 px-4 py-3 transition-colors', pick === s ? 'border-accent bg-accent-tint' : 'border-line hover:bg-sunken')}>
                <input type="radio" name="priority" value={s} checked={pick === s} onChange={() => setPick(s)} className="size-4 accent-[var(--primary)]" />
                <SeverityBadge level={s} />
              </label>
            ))}
          </div>
          {tried && !pick && <p role="alert" className="mt-2 pl-1 text-footnote text-crit">Choose a priority.</p>}
        </fieldset>
        <Field label={needNote ? 'Reason' : 'Note (optional)'} error={noteError}>{(p) => <Textarea {...p} rows={2} value={note} onChange={(e) => setNote(e.target.value)} />}</Field>
      </div>
    </Modal>
  )
}

export function ReassessModal({ onClose, onSubmit }: { onClose: () => void; onSubmit: (note: string) => void }) {
  const [note, setNote] = useState('')
  const [tried, setTried] = useState(false)
  const submit = () => { setTried(true); if (note.trim().length >= 5) onSubmit(note.trim()) }
  return (
    <Modal open onClose={onClose} title="Request reassessment" description="The current ML result is set aside and a new assessment is requested. Your earlier confirmed priority, if any, stays in the history."
      footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><PrimaryButton onClick={submit}>Request reassessment</PrimaryButton></>}>
      <Field label="Reason" error={tried && note.trim().length < 5 ? 'Say what changed, for example "new vital signs taken".' : undefined}>{(p) => <Textarea {...p} rows={3} value={note} onChange={(e) => setNote(e.target.value)} />}</Field>
    </Modal>
  )
}
