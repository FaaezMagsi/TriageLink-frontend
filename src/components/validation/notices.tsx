import { LinkButton, Notice } from '@/components/ui'
import { Cpu, Info, TriangleAlert } from 'lucide-react'
import { THRESHOLD_NOTICE } from '@/lib/validation'
import { summaryText, type PatientSummary } from '@/lib/verification'

export function ThresholdNotice() {
  return <Notice icon={Info}>{THRESHOLD_NOTICE}</Notice>
}

/** Shown at the top of a patient record when values need checking. */
export function PatientValidationBanner({ summary, to }: { summary: PatientSummary; to: string }) {
  if (summary.state !== 'requires') return null
  return (
    <Notice role="status" tone="warn" icon={TriangleAlert} action={<LinkButton to={to} variant="ghost" size="sm" className="bg-surface shadow-sm hover:bg-sunken">Review values</LinkButton>}>
      <span className="font-semibold">{summaryText(summary)}.</span> Values are shown exactly as entered and are marked unverified until staff act.{summary.blocking > 0 && ' The priority suggestion is on hold.'}
    </Notice>
  )
}

export function ModelHoldNotice({ blocking }: { blocking: number }) {
  return (
    <Notice role="status" tone="warn" icon={Cpu}>
      <span className="font-semibold">Suggestion on hold.</span> {blocking} {blocking === 1 ? 'input is' : 'inputs are'} not confirmed. The model will not use an unconfirmed value as if it were a confirmed measurement.
    </Notice>
  )
}
