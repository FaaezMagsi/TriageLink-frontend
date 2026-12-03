import { TriangleAlert } from 'lucide-react'
import { Card, CardHeader, StatusLabel } from '@/components/ui'
import type { PatientRecord } from '@/data/mock'
import { VITALS } from '@/lib/vitals'
import { currentValue, issueByField, type PatientIssue } from '@/lib/verification'
import { CATEGORY_META, STATUS_META } from '@/lib/validation'
import { formatClock, formatDay, formatRelative } from '@/lib/time'
import { cn } from '@/lib/cn'
import { Pending, Rows } from './parts'
import { PatientPriority } from '../PatientPriority'
import { isActive } from '@/data/mock/selectors'
import type { TriageView } from '@/lib/ml'

export function OverviewTab({ r, now, issues, view }: { r: PatientRecord; now: number; issues: PatientIssue[]; view: TriageView }) {
  const e = r.encounter
  const by = issueByField(issues)
  const ageIssue = by.Age_Years
  const age = ageIssue ? currentValue(ageIssue) : e.age
  const open = issues.filter((i) => i.status === 'unverified' || i.status === 'pending')
  const attention = [e.escalated && e.escalationNote, e.urgentReview && `Waiting ${e.waitedMin} min for urgent review`, ...open.map((i) => `${i.label}: ${CATEGORY_META[i.category].label.toLowerCase()} (${STATUS_META[i.status].label.toLowerCase()})`)].filter(Boolean) as string[]
  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <Card padding="lg">
        <CardHeader title="Current status" />
        <Rows rows={[
          ['Priority', <PatientPriority key="p" view={view} active={isActive(e)} />],
          ['Status', <StatusLabel key="s" status={e.status} />],
          ['Room zone', e.zone ?? <Pending key="p1">Not in a room</Pending>],
          ['Doctor', e.doctor ?? <Pending key="p2">Not assigned</Pending>],
          ['Arrived', `${formatDay(e.arrivedAt)}, ${formatClock(e.arrivedAt)} (${formatRelative(now, e.arrivedAt)})`],
          ['Complaint', e.complaint],
        ]} />
      </Card>

      <Card padding="lg" className="lg:col-span-2">
        <CardHeader title="Vital signs at arrival" description="Values are shown exactly as entered. Highlighted values are flagged and not yet confirmed." />
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {VITALS.map((v) => {
            const issue = by[v.key]
            const val = issue ? currentValue(issue) : r.vitals[v.key]
            const flagged = issue && (issue.status === 'unverified' || issue.status === 'pending' || issue.status === 'reviewed')
            return (
              <li key={v.key} className={cn('rounded-md px-4 py-3', flagged ? 'bg-mod-tint' : 'bg-sunken')}>
                <p className={cn('text-footnote', flagged ? 'text-ink-2' : 'text-muted')}>{v.short}</p>
                <p className="num mt-1 text-title3 text-ink">{val ?? '–'}<span className={cn('ml-1 text-footnote font-normal', flagged ? 'text-ink-2' : 'text-muted')}>{v.unit}</span></p>
                {issue ? <p className="mt-1 text-footnote font-medium text-ink-2">{STATUS_META[issue.status].label}{issue.status === 'corrected' ? ` (was ${issue.original})` : ''}</p> : <p className="mt-1 text-footnote text-muted">No issue</p>}
              </li>
            )
          })}
        </ul>
      </Card>

      <Card padding="lg">
        <CardHeader title="Patient information" />
        <Rows rows={[
          ['Name', `${r.firstName} ${r.lastName}`],
          ['Date of birth', `${formatDay(r.dob)} ${new Date(r.dob).getFullYear()} (age ${age ?? 'not recorded'})`],
          ['Gender', e.gender === 'Male' || e.gender === 'Female' ? e.gender : <Pending key="p3">Not recorded</Pending>],
          ['Contact', r.contact],
          ['Emergency', r.emergencyContact],
          ['Address', r.address],
        ]} />
      </Card>

      <Card padding="lg">
        <CardHeader title="Medical background" />
        <Rows rows={[
          ['Arrival mode', r.arrivalMode],
          ['History', r.medicalHistory === 'Not recorded' ? <Pending key="p4">Not recorded</Pending> : r.medicalHistory],
          ['Allergies', r.allergies],
          ['Conditions', r.existingConditions],
        ]} />
      </Card>

      <Card padding="lg">
        <CardHeader title="Needs attention" />
        {attention.length === 0 ? <p className="text-callout text-muted">Nothing flagged for this patient.</p> : (
          <ul className="flex flex-col gap-3">
            {attention.map((a) => <li key={a} className="flex items-start gap-3 text-callout text-ink"><TriangleAlert className="mt-0.5 size-4 shrink-0 text-mod" aria-hidden="true" />{a}</li>)}
          </ul>
        )}
      </Card>
    </div>
  )
}
