import { useState } from 'react'
import { Button, Field, Input, Modal, PrimaryButton, Textarea } from '@/components/ui'
import { CATEGORY_META, FIELD_BY_KEY, validateField } from '@/lib/validation'
import type { PatientIssue } from '@/lib/verification'

export type IssueAction = 'edit' | 'review'
interface Props { issue: PatientIssue; mode: IssueAction; onClose: () => void; onEdit: (value: number, reason: string) => void; onReview: (note: string) => void }

/** Edit a value or mark it reviewed. The original entry is shown and is never overwritten. */
export function IssueActionModal({ issue, mode, onClose, onEdit, onReview }: Props) {
  const f = FIELD_BY_KEY[issue.field]
  const [raw, setRaw] = useState('')
  const [reason, setReason] = useState('')
  const [tried, setTried] = useState(false)

  const num = raw.trim() === '' ? null : Number(raw)
  const check = mode === 'edit' && num != null && !Number.isNaN(num) ? validateField(issue.field, num) : null
  const blocked = check != null && (check.category === 'invalid' || check.category === 'unit-mismatch')
  const valueError = mode !== 'edit' ? undefined : num == null || Number.isNaN(num) ? (tried ? `Enter the corrected ${f.label.toLowerCase()}.` : undefined) : blocked ? `${check.explanation} Enter a value in ${f.unit}.` : undefined
  const reasonError = tried && reason.trim().length < 5 ? (mode === 'edit' ? 'Say where the new value came from, for example "re-measured at the bedside".' : 'Add a short note about what was reviewed.') : undefined

  const submit = () => {
    setTried(true)
    if (reason.trim().length < 5) return
    if (mode === 'review') { onReview(reason.trim()); return }
    if (num == null || Number.isNaN(num) || blocked) return
    onEdit(num, reason.trim())
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={mode === 'edit' ? `Edit ${f.label.toLowerCase()}` : `Mark ${f.label.toLowerCase()} as reviewed`}
      description={mode === 'edit' ? 'The new value is saved next to the original. The original entry is kept in the history.' : 'Reviewed means a person looked at it. The value stays unconfirmed and is not used as a confirmed value.'}
      footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><PrimaryButton onClick={submit}>{mode === 'edit' ? 'Save corrected value' : 'Mark as reviewed'}</PrimaryButton></>}
    >
      <div className="flex flex-col gap-5">
        <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 rounded-md bg-sunken p-4 text-callout">
          <dt className="text-muted">Original entry</dt><dd className="num font-semibold text-ink">{issue.original == null ? 'Not recorded' : `${issue.original} ${issue.unit}`}</dd>
          <dt className="text-muted">Flagged as</dt><dd className="font-medium text-ink">{CATEGORY_META[issue.category].label}</dd>
        </dl>
        {mode === 'edit' && (
          <Field label={`Corrected value (${f.unit})`} error={valueError} hint={check && !blocked ? `${check.explanation} You can still save it. It will stay flagged for the record.` : `Allowed range ${f.hard[0]} to ${f.hard[1]} ${f.unit}.`}>
            {(p) => <Input {...p} type="number" inputMode={f.integer ? 'numeric' : 'decimal'} step={f.step} suffix={f.unit} value={raw} onChange={(e) => setRaw(e.target.value)} autoFocus />}
          </Field>
        )}
        <Field label={mode === 'edit' ? 'Source of the new value' : 'Note'} error={reasonError} hint={mode === 'edit' ? 'Required. Shown in the verification history.' : 'Required. Shown in the verification history.'}>
          {(p) => <Textarea {...p} rows={2} value={reason} onChange={(e) => setReason(e.target.value)} />}
        </Field>
      </div>
    </Modal>
  )
}
