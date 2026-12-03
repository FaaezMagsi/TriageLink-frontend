import { Check, Circle, Clock3, Lock, Minus } from 'lucide-react'
import { Card, CardHeader, Well } from '@/components/ui'
import type { PatientRecord, StepState } from '@/data/mock'
import { formatClock, formatDay } from '@/lib/time'
import { cn } from '@/lib/cn'
import { Pending, Rows, Scope } from './parts'

export function ClinicalNotesTab({ r }: { r: PatientRecord }) {
  return (
    <div className="flex flex-col gap-section">
      <Scope kind="info">Read-only in this phase. Adding notes needs a backend, which this demo does not have. These notes are fictional.</Scope>
      {r.notes.length === 0 && <Card><p className="text-body text-muted">No notes yet. This patient has not been triaged.</p></Card>}
      <ul className="flex flex-col gap-4">
        {r.notes.map((n) => (
          <li key={n.id}>
            <Card>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="text-headline text-ink">{n.author}</p>
                <p className="num text-footnote text-muted">{formatDay(n.at)}, {formatClock(n.at)}</p>
              </div>
              <p className="text-footnote text-muted">{n.role}</p>
              <p className="mt-3 text-body text-ink-2">{n.text}</p>
            </Card>
          </li>
        ))}
      </ul>
    </div>
  )
}

const DOT: Record<StepState, string> = {
  done: 'bg-ink text-surface',
  current: 'bg-surface text-ink ring-2 ring-ink',
  upcoming: 'bg-sunken text-muted',
  skipped: 'bg-sunken text-muted',
}

export function TimelineTab({ r }: { r: PatientRecord }) {
  const steps = r.timeline
  return (
    <div className="flex flex-col gap-section">
      <Card>
        <CardHeader title="Patient lifecycle" description="From registration to the end of the visit." />
        <ol className="flex flex-wrap items-center gap-2" aria-label="Lifecycle overview">
          {steps.map((s, i) => (
            <li key={s.key} className="flex items-center gap-2">
              <span className={cn('rounded-full px-3 py-1 text-footnote font-semibold', s.state === 'current' ? 'bg-ink text-surface' : s.state === 'done' ? 'bg-sunken text-ink' : 'bg-sunken text-muted')} aria-current={s.state === 'current' ? 'step' : undefined}>{s.label}</span>
              {i < steps.length - 1 && <span className="text-faint" aria-hidden="true">→</span>}
            </li>
          ))}
        </ol>
      </Card>
      <Card>
        <CardHeader title="Timeline" />
        <ol className="flex flex-col">
          {steps.map((s, i) => (
            <li key={s.key} className="relative flex gap-5 pb-8 last:pb-0">
              {i < steps.length - 1 && <span className={cn('absolute left-[15px] top-8 h-[calc(100%-2rem)] w-0.5', s.state === 'done' ? 'bg-ink' : 'bg-line')} aria-hidden="true" />}
              <span className={cn('relative grid size-8 shrink-0 place-items-center rounded-full', DOT[s.state])} aria-hidden="true">
                {s.state === 'done' ? <Check className="size-4" /> : s.state === 'skipped' ? <Minus className="size-4" /> : s.state === 'current' ? <Clock3 className="size-4" /> : <Circle className="size-3.5" />}
              </span>
              <div className="min-w-0 pt-1">
                <p className={cn('text-callout font-semibold', s.state === 'upcoming' || s.state === 'skipped' ? 'text-muted' : 'text-ink')}>{s.label.replaceAll('_', ' ')}</p>
                <p className="num text-footnote text-muted">
                  {s.at ? `${formatDay(s.at)}, ${formatClock(s.at)}` : s.state === 'current' ? 'In progress' : s.state === 'skipped' ? 'Not needed' : 'Not reached yet'}
                  {s.note && s.at ? ` · ${s.note}` : ''}
                </p>
              </div>
            </li>
          ))}
        </ol>
      </Card>
    </div>
  )
}

export function PostAssessmentTab({ r }: { r: PatientRecord }) {
  const p = r.post
  const none = <Pending key="p1">{p.recorded ? 'Not recorded' : 'Not recorded yet'}</Pending>
  const mode = p.dischargeMode === 'Home' ? 'Discharged home' : p.dischargeMode === 'Admitted' ? 'Admitted to a ward' : p.dischargeMode === 'Transferred' ? 'Transferred to another hospital' : null
  return (
    <div className="flex flex-col gap-section">
      <Scope kind="post">Recorded after assessment, when the visit ends. These fields are never used as input for the initial triage prediction.{!p.recorded && ' This patient is still in the department, so most fields are empty.'}</Scope>
      <div className="grid gap-section lg:grid-cols-2">
        <Card>
          <CardHeader title="Diagnosis and treatment" />
          <Rows rows={[['Diagnosis', p.diagnosis ?? none], ['Brief summary', p.summary ?? none], ['Treatment advised', p.treatment ?? none]]} />
        </Card>
        <Card>
          <CardHeader title="Doctor details" />
          <Rows rows={[['Name', p.doctor?.name ?? <Pending key="p2">Not assigned yet</Pending>], ['Role', p.doctor?.role ?? <Pending key="p3">–</Pending>], ['Registration no.', p.doctor?.regNo ?? <Pending key="p4">–</Pending>]]} />
        </Card>
        <Card className="lg:col-span-2">
          <CardHeader title="Discharge" />
          <Rows className="sm:grid-cols-[minmax(0,8.5rem)_1fr]" rows={[
            ['Discharge mode', mode ?? none],
            ['Discharge time', p.dischargeTime ? `${formatDay(p.dischargeTime)}, ${formatClock(p.dischargeTime)}` : none],
            ['Follow-up advice', p.followUp ?? none],
          ]} />
        </Card>
      </div>
      <Card>
        <CardHeader title="Investigations" description="Tests and imaging ordered during the visit. Results are fictional." />
        <ul className="grid gap-3 sm:grid-cols-2">
          {p.investigations.map((i) => (
            <Well as="li" key={i.key}>
              <p className="text-callout font-semibold text-ink">{i.label}</p>
              <p className="mt-0.5 text-footnote text-muted">{i.ordered == null ? 'Not recorded yet' : i.ordered ? (i.result ?? 'Result pending') : 'Not ordered'}</p>
            </Well>
          ))}
        </ul>
        <p className="mt-4 flex items-center gap-2 text-footnote text-muted"><Lock className="size-3.5" aria-hidden="true" />Excluded from the triage model.</p>
      </Card>
    </div>
  )
}
