import { CheckCircle2 } from 'lucide-react'
import { Card, CardHeader, Table, TableWrap, TBody, TD, TH, THead, TR } from '@/components/ui'
import type { PatientRecord } from '@/data/mock'
import { FIELDS } from '@/lib/validation'
import { isOpen } from '@/lib/validation'
import { summarize, type PatientIssue } from '@/lib/verification'
import { IssueCard } from '@/components/validation/IssueCard'
import { ThresholdNotice } from '@/components/validation/notices'
import { CheckCell, Scope, ValueCell } from './parts'
import { initialFields } from './initial-fields'

export function InitialAssessmentTab({ r, issues }: { r: PatientRecord; issues: PatientIssue[] }) {
  const rows = initialFields(r, issues)
  return (
    <div className="flex flex-col gap-6">
      <Scope kind="initial">Recorded when the patient arrived. These 13 fields are the only inputs the triage suggestion may use. Values are shown exactly as entered unless staff corrected them.</Scope>
      <TableWrap>
        <Table className="min-w-[720px]">
          <caption className="sr-only">Initial assessment fields</caption>
          <THead><TR><TH>Dataset field</TH><TH>Meaning</TH><TH>Value</TH><TH>Data check</TH></TR></THead>
          <TBody>
            {rows.map((x) => (
              <TR key={x.field}>
                <TD className="whitespace-nowrap font-mono text-footnote text-ink-2">{x.field}</TD>
                <TD>{x.label}</TD>
                <TD><ValueCell x={x} /></TD>
                <TD><CheckCell x={x} /></TD>
              </TR>
            ))}
          </TBody>
        </Table>
      </TableWrap>
    </div>
  )
}

export function DataQualityTab({ issues }: { issues: PatientIssue[] }) {
  const sum = summarize(issues)
  const open = issues.filter((i) => isOpen(i.status))
  const closed = issues.filter((i) => !isOpen(i.status))
  const checked = FIELDS.length
  return (
    <div className="flex flex-col gap-6">
      <Scope kind="info">Every flagged value is shown exactly as it was entered. Nothing is replaced automatically. Staff verify it, edit it with a reason, or mark it as reviewed, and each step is recorded.</Scope>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-6">
        {([['Fields checked', checked], ['Flagged values', sum.total], ['Need verification', sum.open], ['Resolved', closed.length]] as const).map(([l, n]) => (
          <Card key={l} padding="md"><p className="text-callout text-muted">{l}</p><p className="num mt-2 text-largetitle text-ink">{n}</p></Card>
        ))}
      </div>
      {issues.length === 0 ? (
        <Card padding="lg"><p className="flex items-center gap-3 text-callout text-ink-2"><CheckCircle2 className="size-5 text-low" aria-hidden="true" />No problems found in age or the 8 vital signs.</p></Card>
      ) : (
        <>
          {open.length > 0 && <Card padding="lg"><CardHeader title="Need verification" description="Unverified or pending review." /><ul className="flex flex-col divide-y divide-line">{open.map((i) => <IssueCard key={i.key} issue={i} />)}</ul></Card>}
          {closed.length > 0 && <Card padding="lg"><CardHeader title="Resolved" description="Verified, corrected or reviewed." /><ul className="flex flex-col divide-y divide-line">{closed.map((i) => <IssueCard key={i.key} issue={i} />)}</ul></Card>}
        </>
      )}
      <ThresholdNotice />
    </div>
  )
}
