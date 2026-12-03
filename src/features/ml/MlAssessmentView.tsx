import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Cpu, FlaskConical, History, Lock, RefreshCw, RotateCcw, Stethoscope, UserCheck } from 'lucide-react'
import { Button, Card, CardHeader, PrimaryButton, SeverityBadge, Table, TableWrap, TBody, TD, TH, THead, TR } from '@/components/ui'
import type { PatientRecord } from '@/data/mock'
import { MODEL_INFO, type MlEvent } from '@/lib/ml'
import { formatClock, formatDay } from '@/lib/time'
import { cn } from '@/lib/cn'
import { MlStateBadge, SafetyDisclaimer, SimulatedTag } from '@/components/ml/ml-badges'
import { ModelHoldNotice } from '@/components/validation/notices'
import { CheckCell, Pending, Rows, ValueCell } from '@/features/patients/details/parts'
import { POST_FIELDS } from '@/features/patients/details/post-fields'
import { initialFields } from '@/features/patients/details/initial-fields'
import { ROUTES } from '@/app/routes'
import { ConfirmPriorityModal, ReassessModal } from './ConfirmPriorityModal'
import { useMl, useTriage } from './useMl'

const when = (at: number) => `${formatDay(at)}, ${formatClock(at)}`
const EVENT_TEXT: Record<MlEvent['action'], string> = { run: 'Simulated assessment run', retry: 'Service retried', confirm: 'Priority confirmed', reassess: 'Reassessment requested' }

/** The ML assessment for one patient. Used as a full page and inside the patient record tab. */
export function MlAssessmentView({ r, showPatient }: { r: PatientRecord; showPatient?: boolean }) {
  const e = r.encounter
  const t = useTriage(e)!
  const { run, retry, confirm, reassess } = useMl()
  const [modal, setModal] = useState<'confirm' | 'reassess' | null>(null)
  const { ml, decision, events, differs, issues, summary } = t
  const fields = initialFields(r, issues)
  const dqLink = `${ROUTES.patients.path}/${encodeURIComponent(e.id)}?tab=quality`
  const canRun = ml.state === 'pending'

  return (
    <div className="flex flex-col gap-6">
      <SafetyDisclaimer />
      <p className="flex items-start gap-3 rounded-md border border-dashed border-[var(--line-strong)] px-4 py-3 text-callout text-ink-2"><FlaskConical className="mt-0.5 size-4 shrink-0 text-muted" aria-hidden="true" /><span><span className="font-semibold text-ink">Simulated results.</span> {MODEL_INFO.note}</span></p>
      {ml.blocking > 0 && <ModelHoldNotice blocking={ml.blocking} />}

      {showPatient && (
        <Card padding="lg">
          <CardHeader title="Patient information" action={<Link to={`${ROUTES.patients.path}/${encodeURIComponent(e.id)}`} className="text-callout font-semibold text-ink underline-offset-4 hover:underline">Open patient record</Link>} />
          <div className="grid gap-x-10 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
            <Rows rows={[['Name', `${r.firstName} ${r.lastName}`], ['ID', <span key="i" className="num">{e.id}</span>], ['Age', fields[0]!.value], ['Gender', fields[1]!.value]]} />
            <Rows rows={[['Arrived', `${when(e.arrivedAt)}`], ['Arrival mode', r.arrivalMode], ['Complaint', e.complaint], ['History', r.medicalHistory]]} />
            <Rows rows={[['Status', e.status], ['Doctor', e.doctor ?? <Pending key="d">Not assigned</Pending>], ['Recorded priority', <span key="p" className="inline-flex items-center gap-2"><SeverityBadge level={e.priority} /><span className="text-footnote font-normal text-muted">demo simulation</span></span>]]} />
          </div>
        </Card>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card padding="lg" className="min-w-0">
          <CardHeader title="ML assessment" description="Machine-learning suggestion" action={<SimulatedTag />} />
          <MlStateBadge state={ml.state} className="text-callout" />
          <p className="mt-3 text-callout text-ink-2">{ml.reason}</p>

          <div className="mt-6 rounded-md bg-sunken p-5">
            <p className="text-callout font-semibold text-muted">ML predicted category</p>
            {ml.predicted ? <div className="mt-2 flex flex-wrap items-center gap-3"><SeverityBadge level={ml.predicted} size="lg" /><SimulatedTag /></div> : <p className="mt-2 flex items-center gap-2 text-headline text-ink"><Cpu className="size-5 text-muted" aria-hidden="true" />No category produced</p>}
            <p className="mt-3 text-footnote text-muted">This is a machine suggestion. It is not the clinical priority.</p>
          </div>

          <Rows className="mt-6" rows={[
            ['Model version', <span key="v" className="num">{ml.modelVersion}</span>],
            ['Assessed', ml.assessedAt ? when(ml.assessedAt) : <Pending key="a">Not assessed</Pending>],
            ['Model confidence', <span key="c" className="font-normal text-muted">Not shown. The demo has no model that reports a meaningful confidence value.</span>],
          ]} />

          {(canRun || ml.state === 'unavailable') && (
            <div className="mt-6 flex flex-wrap gap-3">
              {canRun && <PrimaryButton onClick={() => run(e.id)} leftIcon={<RefreshCw className="size-4" />}>Run simulated assessment</PrimaryButton>}
              {ml.state === 'unavailable' && <Button variant="secondary" onClick={() => retry(e.id)} leftIcon={<RotateCcw className="size-4" />}>Retry service</Button>}
            </div>
          )}
          {ml.state === 'unavailable' && <p className="mt-3 text-footnote text-muted">Triage does not wait for the service. A clinician can confirm a priority now.</p>}
        </Card>

        <Card padding="lg" className="min-w-0">
          <CardHeader title="Clinician review" description="A person decides. The ML category is only an input to that decision." />
          <div className="rounded-md bg-sunken p-5">
            <p className="text-callout font-semibold text-muted">Clinician-confirmed priority</p>
            {decision ? (
              <>
                <div className="mt-2 flex flex-wrap items-center gap-3"><SeverityBadge level={decision.priority} size="lg" /></div>
                <p className="mt-3 text-callout text-ink-2">Confirmed by {decision.by} · {when(decision.at)}</p>
                {decision.note && <p className="mt-1 text-callout text-ink-2">Note: {decision.note}</p>}
                {differs && ml.predicted && <p className="mt-3 text-callout font-semibold text-ink">Differs from the ML category ({ml.predicted}). The clinician's priority is the one that applies.</p>}
              </>
            ) : <p className="mt-2 text-headline text-ink">Not confirmed yet</p>}
          </div>
          <Rows className="mt-6" rows={[['Review status', decision ? 'Confirmed by clinician' : ml.reassessRequested ? 'Reassessment requested' : ml.state === 'review-required' || ml.state === 'low-confidence' ? 'Review required' : 'Awaiting assessment']]} />
          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <PrimaryButton onClick={() => setModal('confirm')} leftIcon={<UserCheck className="size-4" />}>{decision ? 'Change priority' : ml.predicted ? 'Confirm priority' : 'Set priority'}</PrimaryButton>
            <Button variant="secondary" onClick={() => setModal('reassess')} leftIcon={<RefreshCw className="size-4" />}>Request reassessment</Button>
            <Link to={dqLink} className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-sunken px-6 text-callout font-semibold text-ink hover:bg-line"><Stethoscope className="size-4" aria-hidden="true" />Review patient data</Link>
          </div>
          <p className="mt-3 text-footnote text-muted">Demo interactions: nothing is sent to a server and a reload resets them.</p>
        </Card>
      </div>

      <Card padding="lg">
        <CardHeader title="Inputs" description="Age and vital signs from the initial assessment, as entered, with their data-quality status. Test results, treatment and outcome recorded later are never used." action={<Link to={dqLink} className="text-callout font-semibold text-ink underline-offset-4 hover:underline">{summary.state === 'clean' ? 'No data issues' : summary.state === 'requires' ? `${summary.open} to verify` : 'Flags resolved'}</Link>} />
        <TableWrap>
          <Table className="min-w-[640px]">
            <caption className="sr-only">Model inputs</caption>
            <THead><TR><TH>Dataset field</TH><TH>Meaning</TH><TH>Value</TH><TH>Data check</TH></TR></THead>
            <TBody>
              {fields.map((x) => (
                <TR key={x.field}><TD className="whitespace-nowrap font-mono text-footnote text-ink-2">{x.field}</TD><TD>{x.label}</TD><TD><ValueCell x={x} /></TD><TD><CheckCell x={x} /></TD></TR>
              ))}
            </TBody>
          </Table>
        </TableWrap>
      </Card>

      <Card padding="lg">
        <CardHeader title="Contributing factors" action={<SimulatedTag />} />
        <p className="rounded-md bg-sunken px-4 py-3 text-callout text-ink-2">The demo has no model that explains its output, so there are no model-derived factors. The list below only shows inputs that sit outside the usual range. It is a plain range check, not an explanation of the ML category, and it must not be read as one.</p>
        {ml.factors.length === 0 ? <p className="mt-4 text-callout text-muted">{ml.predicted ? 'No inputs are outside the usual range.' : 'Shown once an assessment exists.'}</p> : (
          <ul className="mt-4 grid gap-3 sm:grid-cols-2">
            {ml.factors.map((f) => <li key={f.id} className="rounded-md border border-line px-4 py-3"><p className="text-callout font-semibold text-ink">{f.label}</p><p className="text-footnote text-muted">{f.detail}</p></li>)}
          </ul>
        )}
      </Card>

      {events.length > 0 && (
        <Card padding="lg">
          <CardHeader title="Review history" description="Actions taken in this session." action={<History className="size-5 text-muted" aria-hidden="true" />} />
          <ol className="flex flex-col gap-3 border-l-2 border-line pl-4" aria-label="Review history">
            {[...events].reverse().map((ev) => (
              <li key={ev.id} className="text-footnote"><p className="font-semibold text-ink">{EVENT_TEXT[ev.action]}{ev.priority ? `: ${ev.priority}` : ''} <span className="font-normal text-muted">· {when(ev.at)} · {ev.staff}</span></p>{ev.note && <p className="text-muted">{ev.note}</p>}</li>
            ))}
          </ol>
        </Card>
      )}

      <Card padding="lg" className={cn('border border-dashed border-[var(--line-strong)] bg-sunken shadow-none')}>
        <CardHeader title="Never used as inputs" description="Recorded after assessment. Excluded from the assessment." />
        <ul className="flex flex-wrap gap-2">{POST_FIELDS.map((p) => <li key={p} className="inline-flex items-center gap-2 rounded-full bg-surface px-3.5 py-1.5 text-footnote font-medium text-ink-2"><Lock className="size-3.5 text-muted" aria-hidden="true" />{p}</li>)}</ul>
      </Card>

      {modal === 'confirm' && <ConfirmPriorityModal ml={ml} onClose={() => setModal(null)} onConfirm={(p, n) => { confirm(e.id, p, n); setModal(null) }} />}
      {modal === 'reassess' && <ReassessModal onClose={() => setModal(null)} onSubmit={(n) => { reassess(e.id, n); setModal(null) }} />}
    </div>
  )
}

