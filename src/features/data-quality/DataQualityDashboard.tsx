import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronLeft, ChevronRight, ShieldCheck } from 'lucide-react'
import { Page } from '@/components/layout/PageContainer'
import { Card, CardHeader, EmptyState, PageHeader, SegmentedControl, Select, SeverityBadge, Table, TableWrap, TBody, TD, TH, THead, TR, SimulatedBadge } from '@/components/ui'
import { useDemoData, RANGES, type RangeKey } from '@/data/mock'
import { CATEGORIES, CATEGORY_META, FIELD_BY_KEY, FIELDS, isOpen, type IssueCategory } from '@/lib/validation'
import { CategoryBadge, PatientDataFlag, VerificationStatusLabel } from '@/components/validation/badges'
import { ThresholdNotice } from '@/components/validation/notices'
import { useVerification } from '@/features/verification/useVerification'
import { qualityStats } from '@/features/verification/stats'
import { PRIORITY_RANK } from '@/lib/severity'
import { ROUTES } from '@/app/routes'

const LABELS = ['Today', '7 days', '30 days'] as const
const KEYS: Record<(typeof LABELS)[number], RangeKey> = { Today: 'today', '7 days': '7d', '30 days': '30d' }
const SIZE = 10

function Stat({ label, value, hint }: { label: string; value: number; hint: string }) {
  return <Card padding="md"><p className="text-callout text-muted">{label}</p><p className="num mt-2 text-largetitle text-ink">{value.toLocaleString()}</p><p className="mt-1 text-footnote text-muted">{hint}</p></Card>
}

export function DataQualityDashboard() {
  const { snapshot } = useDemoData()
  const { overrides, actions } = useVerification()
  const [label, setLabel] = useState<(typeof LABELS)[number]>('7 days')
  const [category, setCategory] = useState<IssueCategory | 'all'>('all')
  const [onlyOpen, setOnlyOpen] = useState(true)
  const [page, setPage] = useState(1)
  const range = KEYS[label]
  const rangeLong = RANGES.find((r) => r.value === range)!.long

  const st = useMemo(() => qualityStats(snapshot, range, overrides), [snapshot, range, overrides])
  const rows = useMemo(() => st.rows
    .filter((r) => (onlyOpen ? r.summary.state === 'requires' : true))
    .filter((r) => category === 'all' || r.issues.some((i) => i.category === category && (!onlyOpen || isOpen(i.status))))
    .sort((a, b) => PRIORITY_RANK[a.encounter.priority] - PRIORITY_RANK[b.encounter.priority] || b.encounter.arrivedAt - a.encounter.arrivedAt), [st, onlyOpen, category])
  const pages = Math.max(1, Math.ceil(rows.length / SIZE))
  const p = Math.min(page, pages)
  const shown = rows.slice((p - 1) * SIZE, p * SIZE)
  const clean = st.total - st.rows.length

  return (
    <Page>
      <PageHeader title="Data Quality" description={`Values that are missing, impossible, suspicious or in the wrong unit, for ${rangeLong}. Nothing is corrected automatically.`} badge={<SimulatedBadge label={`Demo data${actions > 0 ? ` · ${actions} staff ${actions === 1 ? 'action' : 'actions'} this session`.slice(0) : ''}`} />} />
      <SegmentedControl label="Date range" options={LABELS} value={label} onChange={(l) => { setLabel(l); setPage(1) }} className="w-full sm:w-[22rem]" />

      <section aria-label="Data quality summary" className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
        <Stat label="Total records" value={st.total} hint={`${clean.toLocaleString()} have no flagged values`} />
        <Stat label="Require verification" value={st.requiring} hint="At least one open flag" />
        <Stat label="Invalid values" value={st.open.invalid} hint="Open. Impossible readings" />
        <Stat label="Missing values" value={st.open.missing} hint="Open. Nothing recorded" />
        <Stat label="Suspicious values" value={st.open.suspicious} hint="Open. Outside the usual range" />
        <Stat label="Verified records" value={st.verified} hint="Every flag resolved by staff" />
        <Stat label="Pending verification" value={st.pending} hint="Sent for a second check" />
        <Stat label="Corrected values" value={st.corrected} hint="Replaced by staff. Originals kept" />
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.1fr_1fr]">
        <Card padding="lg" className="min-w-0">
          <CardHeader title="By category" description="Open means not yet resolved by staff." />
          <ul className="flex flex-col divide-y divide-line">
            {CATEGORIES.map((c) => (
              <li key={c} className="flex items-start justify-between gap-4 py-4 first:pt-0 last:pb-0">
                <div className="min-w-0"><CategoryBadge category={c} /><p className="mt-2 text-footnote text-muted">{CATEGORY_META[c].meaning}</p></div>
                <div className="shrink-0 text-right"><p className="num text-title2 text-ink">{st.open[c]}</p><p className="text-footnote text-muted">open of {st.flagged[c]}</p></div>
              </li>
            ))}
          </ul>
        </Card>
        <Card padding="lg" className="min-w-0">
          <CardHeader title="How a value is judged" description="Rules used by registration and every patient screen." />
          <TableWrap><Table className="min-w-0">
            <caption className="sr-only">Demonstration validation limits</caption>
            <THead><TR><TH>Field</TH><TH>Possible</TH><TH>Common in ED</TH></TR></THead>
            <TBody>{FIELDS.map((f) => <TR key={f.key}><TD>{f.short}</TD><TD className="num whitespace-nowrap">{f.hard[0]} to {f.hard[1]}</TD><TD className="num whitespace-nowrap">{f.usual[0]} to {f.usual[1]} {f.unit}</TD></TR>)}</TBody>
          </Table></TableWrap>
          <div className="mt-4"><ThresholdNotice /></div>
        </Card>
      </div>

      <Card padding="lg">
        <CardHeader title="Records to review" description="Highest priority first. Open a record to verify, edit or mark values as reviewed." />
        <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center">
          <label className="flex items-center gap-3 text-callout text-ink-2"><span className="font-semibold text-muted">Category</span>
            <div className="w-52"><Select aria-label="Filter by category" value={category} onChange={(e) => { setCategory(e.target.value as IssueCategory | 'all'); setPage(1) }} className="h-11 text-callout">
              <option value="all">All categories</option>
              {CATEGORIES.map((c) => <option key={c} value={c}>{CATEGORY_META[c].label}</option>)}
            </Select></div>
          </label>
          <label className="flex items-center gap-3 text-callout text-ink-2"><input type="checkbox" className="size-5 accent-[var(--primary)]" checked={onlyOpen} onChange={(e) => { setOnlyOpen(e.target.checked); setPage(1) }} />Only records that still need verification</label>
        </div>
        {rows.length === 0 ? (
          <EmptyState icon={<ShieldCheck className="size-6" aria-hidden="true" />} title="Nothing to review here" description="No records match. Try another category or a longer date range." />
        ) : (
          <>
            <TableWrap>
              <Table className="min-w-[560px]">
                <caption className="sr-only">Records with flagged values</caption>
                <THead><TR><TH>Patient</TH><TH>Priority</TH><TH>Flagged values</TH><TH>Status</TH><TH>Data check</TH></TR></THead>
                <TBody>
                  {shown.map(({ encounter: e, issues, summary }) => (
                    <TR key={e.id}>
                      <TD className="whitespace-nowrap"><Link to={`${ROUTES.patientDetails.path.replace(':id', e.id)}?tab=quality`} className="font-semibold text-ink hover:underline">{e.name}</Link><span className="num block text-footnote text-muted">{e.id}</span></TD>
                      <TD><SeverityBadge level={e.priority} /></TD>
                      <TD>
                        <ul className="flex flex-col gap-1.5">
                          {issues.slice(0, 3).map((i) => <li key={i.key} className="flex flex-wrap items-center gap-2 text-callout"><span className="num font-medium text-ink">{FIELD_BY_KEY[i.field].short} {i.original == null ? 'missing' : i.original}</span><CategoryBadge category={i.category} className="px-2.5 py-0.5" /></li>)}
                          {issues.length > 3 && <li className="text-footnote text-muted">and {issues.length - 3} more</li>}
                        </ul>
                      </TD>
                      <TD>{(() => { const lead = issues.find((i) => isOpen(i.status)) ?? issues[0]!; return <VerificationStatusLabel status={lead.status} /> })()}</TD>
                      <TD><PatientDataFlag summary={summary} /></TD>
                    </TR>
                  ))}
                </TBody>
              </Table>
            </TableWrap>
            <nav aria-label="Pagination" className="mt-5 flex items-center justify-between gap-4">
              <p className="text-callout text-muted" aria-live="polite">{rows.length.toLocaleString()} records · page {p} of {pages}</p>
              <div className="flex gap-2">
                <button type="button" aria-label="Previous page" disabled={p === 1} onClick={() => setPage(p - 1)} className="grid size-11 place-items-center rounded-full bg-sunken hover:bg-line disabled:opacity-40"><ChevronLeft className="size-5" aria-hidden="true" /></button>
                <button type="button" aria-label="Next page" disabled={p === pages} onClick={() => setPage(p + 1)} className="grid size-11 place-items-center rounded-full bg-sunken hover:bg-line disabled:opacity-40"><ChevronRight className="size-5" aria-hidden="true" /></button>
              </div>
            </nav>
          </>
        )}
      </Card>
    </Page>
  )
}
