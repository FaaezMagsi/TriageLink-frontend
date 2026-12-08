import type { Encounter } from '@/data/mock'
import { LivePriority } from '@/features/patients/PatientPriority'
import { usePriorityOf } from '@/features/patients/usePriorityOf'
import { useCallback, useMemo, useState } from 'react'
import { Info, ShieldCheck } from 'lucide-react'
import { Page } from '@/components/layout/PageContainer'
import { Button, Modal, Card, CardHeader, EmptyState, PageHeader, SegmentedControl, Select, Table, TableWrap, TBody, TD, TH, THead, TR, SimulatedBadge, StatTile, Pagination, TextLink } from '@/components/ui'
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

export function DataQualityDashboard() {
  const { snapshot } = useDemoData()
  const { overrides, actions } = useVerification()
  const [label, setLabel] = useState<(typeof LABELS)[number]>('7 days')
  const [category, setCategory] = useState<IssueCategory | 'all'>('all')
  const [onlyOpen, setOnlyOpen] = useState(true)
  const [page, setPage] = useState(1)
  const [showRules, setShowRules] = useState(false)
  const closeRules = useCallback(() => setShowRules(false), [])
  const range = KEYS[label]
  const rangeLong = RANGES.find((r) => r.value === range)!.long

  const st = useMemo(() => qualityStats(snapshot, range, overrides), [snapshot, range, overrides])
  const priorityOf = usePriorityOf()
  const rank = useCallback((e: Encounter) => { const level = priorityOf(e); return level ? PRIORITY_RANK[level] : 4 }, [priorityOf])
  const rows = useMemo(() => st.rows
    .filter((r) => (onlyOpen ? r.summary.state === 'requires' : true))
    .filter((r) => category === 'all' || r.issues.some((i) => i.category === category && (!onlyOpen || isOpen(i.status))))
    .sort((a, b) => rank(a.encounter) - rank(b.encounter) || b.encounter.arrivedAt - a.encounter.arrivedAt), [st, onlyOpen, category, rank])
  const pages = Math.max(1, Math.ceil(rows.length / SIZE))
  const p = Math.min(page, pages)
  const shown = rows.slice((p - 1) * SIZE, p * SIZE)

  return (
    <Page>
      <PageHeader title="Data Quality" description={`${st.requiring.toLocaleString()} of ${st.total.toLocaleString()} records need verification, for ${rangeLong}.`} badge={<SimulatedBadge label={`Demo data${actions > 0 ? ` · ${actions} staff ${actions === 1 ? 'action' : 'actions'} this session` : ''}`} />}
        actions={<Button variant="secondary" size="sm" aria-haspopup="dialog" onClick={() => setShowRules(true)} leftIcon={<Info className="size-4" aria-hidden="true" />}>How values are judged</Button>} />
      <SegmentedControl label="Date range" options={LABELS} value={label} onChange={(l) => { setLabel(l); setPage(1) }} className="w-full sm:w-[22rem]" />

      <div className="flex flex-col gap-3">
        <section aria-label="Open flags by category" className="grid grid-cols-2 gap-tiles lg:grid-cols-5 max-lg:[&>*:last-child:nth-child(odd)]:col-span-2">
          {CATEGORIES.map((c) => <StatTile key={c} label={CATEGORY_META[c].label} value={st.open[c]} hint={`open of ${st.flagged[c].toLocaleString()}`} />)}
        </section>
        <p className="text-footnote text-muted">{st.verified.toLocaleString()} records verified · {st.pending.toLocaleString()} waiting for a second check · {st.corrected.toLocaleString()} values corrected</p>
      </div>

      <Modal placement="side" open={showRules} onClose={closeRules} title="How values are judged" description="Rules used by registration and every patient screen. Nothing is corrected automatically.">
        <ul className="divide-y divide-line">
          {CATEGORIES.map((c) => <li key={c} className="py-3 first:pt-0"><CategoryBadge category={c} /><p className="mt-1.5 text-footnote text-muted">{CATEGORY_META[c].meaning}</p></li>)}
        </ul>
        <TableWrap className="mt-4"><Table className="min-w-0 [--space-row-x:0.75rem]">
          <caption className="sr-only">Demonstration validation limits</caption>
          <THead><TR><TH>Field</TH><TH>Possible</TH><TH>Common in ED</TH></TR></THead>
          <TBody>{FIELDS.map((f) => <TR key={f.key}><TD>{f.short}</TD><TD className="num">{f.hard[0]} to {f.hard[1]}</TD><TD className="num">{f.usual[0]} to {f.usual[1]} {f.unit}</TD></TR>)}</TBody>
        </Table></TableWrap>
        <div className="mt-4"><ThresholdNotice /></div>
      </Modal>

      <Card>
        <CardHeader title="Records to review" description="Highest priority first. Open a record to verify, edit or mark values as reviewed." />
        <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center">
          <label className="flex items-center gap-3 text-callout text-ink-2"><span className="font-semibold text-muted">Category</span>
            <div className="w-52"><Select aria-label="Filter by category" value={category} onChange={(e) => { setCategory(e.target.value as IssueCategory | 'all'); setPage(1) }} className="h-11 text-callout">
              <option value="all">All categories</option>
              {CATEGORIES.map((c) => <option key={c} value={c}>{CATEGORY_META[c].label}</option>)}
            </Select></div>
          </label>
          <label className="flex min-h-9 items-center gap-3 text-callout text-ink-2 pointer-coarse:min-h-11"><input type="checkbox" className="size-5 accent-[var(--primary)]" checked={onlyOpen} onChange={(e) => { setOnlyOpen(e.target.checked); setPage(1) }} />Only records that still need verification</label>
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
                      <TD className="whitespace-nowrap"><TextLink to={`${ROUTES.patientDetails.path.replace(':id', e.id)}?tab=quality`}>{e.name}</TextLink><span className="num block text-footnote text-muted">{e.id}</span></TD>
                      <TD><LivePriority e={e} /></TD>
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
            <div className="mt-5"><Pagination page={p} pages={pages} onPage={setPage} summary={`${rows.length.toLocaleString()} records`} /></div>
          </>
        )}
      </Card>
    </Page>
  )
}
