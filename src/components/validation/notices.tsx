import { Link } from 'react-router-dom'
import { Cpu, Info, TriangleAlert } from 'lucide-react'
import { THRESHOLD_NOTICE } from '@/lib/validation'
import { summaryText, type PatientSummary } from '@/lib/verification'

export function ThresholdNotice() {
  return <p className="flex items-start gap-3 rounded-md bg-sunken px-4 py-3 text-callout text-ink-2"><Info className="mt-0.5 size-4 shrink-0 text-muted" aria-hidden="true" />{THRESHOLD_NOTICE}</p>
}

/** Shown at the top of a patient record when values need checking. */
export function PatientValidationBanner({ summary, to }: { summary: PatientSummary; to: string }) {
  if (summary.state !== 'requires') return null
  return (
    <div role="status" className="flex flex-wrap items-center justify-between gap-3 rounded-md bg-mod-tint px-5 py-4 text-callout text-ink">
      <p className="flex items-start gap-3"><TriangleAlert className="mt-0.5 size-5 shrink-0 text-mod" aria-hidden="true" /><span><span className="font-semibold">{summaryText(summary)}.</span> Values are shown exactly as entered and are marked unverified until staff act.{summary.blocking > 0 && ' The priority suggestion is on hold.'}</span></p>
      <Link to={to} className="rounded-full bg-surface px-4 py-2 text-callout font-semibold text-ink shadow-sm hover:bg-sunken">Review values</Link>
    </div>
  )
}

export function ModelHoldNotice({ blocking }: { blocking: number }) {
  return (
    <div role="status" className="flex items-start gap-3 rounded-md bg-mod-tint px-4 py-3 text-callout text-ink">
      <Cpu className="mt-0.5 size-5 shrink-0 text-mod" aria-hidden="true" />
      <p><span className="font-semibold">Suggestion on hold.</span> {blocking} {blocking === 1 ? 'input is' : 'inputs are'} not confirmed. The model will not use an unconfirmed value as if it were a confirmed measurement.</p>
    </div>
  )
}
