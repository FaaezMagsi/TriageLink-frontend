import { PatientDataFlag } from '@/components/validation/badges'
import { currentValue, type PatientIssue, type PatientSummary } from '@/lib/verification'
import { useMemo } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useAppNavigate } from '@/app/view-transition'
import { useFlipList } from '@/hooks/useFlipList'
import { SearchX, UserPlus } from 'lucide-react'
import { Page } from '@/components/layout/PageContainer'
import { Button, Card, EmptyState, PageHeader, PrimaryButton, SearchInput, StatusLabel, Table, TableWrap, TBody, TD, TH, THead, TR, SimulatedBadge, FilterButton, FilterGroup, PrioritySegment, type AppliedFilter, Pagination, TextLink } from '@/components/ui'
import { queryPatients, STATUSES, useDemoData, type Encounter, type PatientStatus, type SortKey } from '@/data/mock'
import { isActive } from '@/data/mock/selectors'
import { useTriageResolver } from '@/features/ml/useMl'
import { PatientAge, PatientPriority } from './PatientPriority'
import { listPriority } from './list-priority'
import { ROUTES } from '@/app/routes'
import { SEVERITIES, type Severity } from '@/types/triage'
import { HELD_PRIORITY } from '@/features/triage-queue/queue'
import { formatClock, formatDay, formatRelative } from '@/lib/time'
import { cn } from '@/lib/cn'

const SORTS: { value: string; label: string; key: SortKey; dir: 'asc' | 'desc' }[] = [
  { value: 'arrival-desc', label: 'Newest arrival', key: 'arrival', dir: 'desc' },
  { value: 'arrival-asc', label: 'Oldest arrival', key: 'arrival', dir: 'asc' },
  { value: 'priority-asc', label: 'Most urgent first', key: 'priority', dir: 'asc' },
  { value: 'name-asc', label: 'Name A to Z', key: 'name', dir: 'asc' },
  { value: 'name-desc', label: 'Name Z to A', key: 'name', dir: 'desc' },
  { value: 'age-desc', label: 'Oldest patient', key: 'age', dir: 'desc' },
  { value: 'age-asc', label: 'Youngest patient', key: 'age', dir: 'asc' },
]
const SIZES = [10, 25, 50]
const URGENT_FIRST = [...SEVERITIES].reverse()
/** Columns that only appear when there is room, so the table fits without a horizontal scroll bar. */
const WIDE_ONLY: Record<string, string | undefined> = {
  'Patient ID': 'hidden wide:table-cell',
  Age: 'hidden wide:table-cell',
  Gender: 'hidden ultra:table-cell',
  Doctor: 'hidden ultra:table-cell',
}

/** The age to show: a staff correction wins, and an unresolved flag stays visible. */
function ageOf(recorded: number, issues: PatientIssue[], summary: PatientSummary) {
  const issue = issues.find((i) => i.field === 'Age_Years')
  return { age: issue ? currentValue(issue) : recorded, flagged: !!issue && summary.open_by[issue.category] > 0 }
}

export function PatientListPage() {
  const navigate = useAppNavigate()
  const tableRows = useFlipList<HTMLTableSectionElement>()
  const cardRows = useFlipList<HTMLUListElement>()
  const resolve = useTriageResolver()
  const { snapshot } = useDemoData()
  const [params, setParams] = useSearchParams()

  const sortValue = SORTS.some((s) => s.value === params.get('sort')) ? params.get('sort')! : 'arrival-desc'
  const sort = SORTS.find((s) => s.value === sortValue)!
  const status = (STATUSES as string[]).includes(params.get('status') ?? '') ? (params.get('status') as PatientStatus) : 'all'
  const priorities = (params.get('priority') ?? '').split(',').filter((p): p is Severity => (SEVERITIES as readonly string[]).includes(p))
  const size = SIZES.includes(Number(params.get('size'))) ? Number(params.get('size')) : 10
  const q = params.get('q') ?? ''

  const byPriority = sort.key === 'priority' || priorities.length > 0
  const priorityMap = useMemo(() => new Map(byPriority ? snapshot.encounters.map((e) => [e.id, listPriority(resolve(e), e)] as const) : []), [byPriority, snapshot, resolve])
  const priorityOf = (e: Encounter) => priorityMap.get(e.id) ?? null
  const result = queryPatients(snapshot, { q, priorities, status, sort: sort.key, dir: sort.dir, page: Number(params.get('page')) || 1, size }, priorityOf)

  const set = (patch: Record<string, string | null>, resetPage = true) => {
    const next = new URLSearchParams(params)
    for (const [k, v] of Object.entries(patch)) { if (v == null || v === '' || v === 'all') next.delete(k); else next.set(k, v) }
    if (resetPage) next.delete('page')
    setParams(next, { replace: true })
  }
  const togglePriority = (p: Severity) => {
    const next = priorities.includes(p) ? priorities.filter((x) => x !== p) : [...priorities, p]
    set({ priority: next.join(',') })
  }
  const filtered = q !== '' || priorities.length > 0 || status !== 'all'
  const applied: AppliedFilter[] = [
    ...(sortValue !== 'arrival-desc' ? [{ label: `Sorted by: ${sort.label}`, onRemove: () => set({ sort: null }) }] : []),
    ...(status !== 'all' ? [{ label: `Status: ${status}`, onRemove: () => set({ status: null }) }] : []),
    ...(priorities.length > 1 ? [{ label: `Priority: ${priorities.join(', ')}`, onRemove: () => set({ priority: null }) }] : []),
  ]
  const open = (id: string, source: Element) => navigate(ROUTES.patientDetails.path.replace(':id', id), source)
  const from = result.total === 0 ? 0 : (result.page - 1) * size + 1
  const to = Math.min(result.total, result.page * size)

  return (
    <Page>
      <PageHeader
        title="Patients"
        description="Search, filter and open any patient record."
        badge={<SimulatedBadge />}
        actions={<PrimaryButton onClick={(ev) => navigate(ROUTES.registration.path, ev.currentTarget)} leftIcon={<UserPlus className="size-5" aria-hidden="true" />}>New registration</PrimaryButton>}
      />

      <section aria-label="Search and filters" className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <SearchInput value={q} onValueChange={(v) => set({ q: v })} placeholder="Search patients" aria-label="Filter patient list" className="min-w-[10rem] flex-1 lg:max-w-md" />
          <FilterButton
            count={applied.length}
            applied={applied}
            resultLabel={`${result.total} ${result.total === 1 ? 'patient' : 'patients'}`}
            onReset={() => set({ status: null, priority: null, sort: null })}
          >
            <FilterGroup title="Status" options={[{ value: 'all', label: 'All' }, ...STATUSES.map((s) => ({ value: s as string, label: s as string }))]} selected={[status]} onPick={(v) => set({ status: v })} />
            <FilterGroup title="Priority" note={`Choose one or more. Filters use the clinician-confirmed priority when there is one, otherwise the ML category. Active patients with neither are held at ${HELD_PRIORITY}.`} options={URGENT_FIRST.map((p) => ({ value: p, label: p }))} selected={priorities} onPick={togglePriority} />
            <FilterGroup title="Sort by" options={SORTS} selected={[sortValue]} onPick={(v) => set({ sort: v === 'arrival-desc' ? null : v })} />
          </FilterButton>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <PrioritySegment selected={priorities} onChange={(next) => set({ priority: next.join(',') })} />
          {filtered && result.total > 0 && <Button variant="ghost" size="sm" onClick={() => setParams(new URLSearchParams(sortValue !== 'arrival-desc' ? { sort: sortValue } : {}), { replace: true })}>Clear filters</Button>}
        </div>
      </section>

      {result.total === 0 ? (
        <Card><EmptyState icon={<SearchX className="size-6" aria-hidden="true" />} title="No patients match" description="Try a different search, or clear a filter." action={<Button variant="secondary" onClick={() => setParams(new URLSearchParams(), { replace: true })}>Clear filters</Button>} /></Card>
      ) : (
        <>
          {/* Laptops and up: table. Phones and tablets: cards. The table never scrolls sideways; ID and age move under the name on narrower screens. */}
          <TableWrap className="hidden lg:block">
            <Table className="min-w-0 [--space-row-x:0.75rem]">
              <caption className="sr-only">Patients</caption>
              <THead><TR>{['Patient ID', 'Name', 'Age', 'Gender', 'Arrival', 'Chief complaint', 'Priority', 'Status', 'Data check', 'Doctor'].map((h) => <TH key={h} className={WIDE_ONLY[h]}>{h}</TH>)}</TR></THead>
              <TBody ref={tableRows}>
                {result.rows.map((e) => {
                  const view = resolve(e)
                  const { summary } = view
                  const { age, flagged } = ageOf(e.age, view.issues, summary)
                  return (
                  <TR key={e.id} data-flip={e.id} data-hero-row={e.id} interactive onClick={(ev) => open(e.id, ev.currentTarget)}>
                    <TD className="num hidden whitespace-nowrap text-ink-2 wide:table-cell">{e.id}</TD>
                    <TD className="whitespace-nowrap"><TextLink to={ROUTES.patientDetails.path.replace(':id', e.id)} onClick={(ev) => ev.stopPropagation()}><span data-hero="name" className="inline-block">{e.name}</span></TextLink><span className="num block text-footnote text-muted wide:hidden">{e.id} · <PatientAge age={age} flagged={flagged} /></span></TD>
                    <TD className="num hidden whitespace-nowrap wide:table-cell"><PatientAge age={age} flagged={flagged} /></TD>
                    <TD className="hidden ultra:table-cell">{e.gender === 'Male' || e.gender === 'Female' ? e.gender : <span className="text-muted">Not recorded</span>}</TD>
                    <TD className="whitespace-nowrap"><span className="num block">{formatDay(e.arrivedAt)}, {formatClock(e.arrivedAt)}</span><span className="block text-footnote text-muted">{formatRelative(snapshot.now, e.arrivedAt)}</span></TD>
                    <TD className="max-w-[13rem]">{e.complaint}</TD>
                    <TD><PatientPriority view={view} active={isActive(e)} hero="source" /></TD>
                    <TD><StatusLabel status={e.status} /></TD>
                    <TD><PatientDataFlag summary={summary} className="whitespace-normal" /></TD>
                    <TD className={cn('hidden whitespace-nowrap ultra:table-cell', !e.doctor && 'text-muted')}>{e.doctor ?? 'Not assigned'}</TD>
                  </TR>
                  )
                })}
              </TBody>
            </Table>
          </TableWrap>

          <ul ref={cardRows} className="inset-list lg:hidden">
            {result.rows.map((e) => {
              const view = resolve(e)
              const { summary } = view
              const { age, flagged } = ageOf(e.age, view.issues, summary)
              return (
              <li key={e.id} data-flip={e.id} data-hero-row={e.id}>
                <Link to={ROUTES.patientDetails.path.replace(':id', e.id)} className="block p-4 transition-colors focus-visible:outline-offset-[-2px] active:bg-sunken">
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between sm:gap-3">
                    <div className="min-w-0"><p data-hero="name" className="w-fit max-w-full break-words text-headline text-ink">{e.name}</p><p className="num text-footnote text-muted">{e.id} · <PatientAge age={age} flagged={flagged} /> · {e.gender === 'Male' || e.gender === 'Female' ? e.gender : 'Not recorded'}</p></div>
                    <div className="shrink-0"><PatientPriority view={view} active={isActive(e)} hero="source" /></div>
                  </div>
                  <p className="mt-3 text-callout text-ink">{e.complaint}</p>
                  <div className="mt-3 flex items-center justify-between gap-3 text-footnote text-muted">
                    <StatusLabel status={e.status} className="text-footnote" />
                    <span>{formatRelative(snapshot.now, e.arrivedAt)}</span>
                  </div>
                  <p className="mt-1 text-footnote text-muted">{e.doctor ?? 'No doctor assigned'}</p>
                  {summary.state !== 'clean' && <div className="mt-3 border-t border-line pt-3"><PatientDataFlag summary={summary} /></div>}
                </Link>
              </li>
              )
            })}
          </ul>

          <Pagination numbered page={result.page} pages={result.pages} onPage={(n) => set({ page: String(n) }, false)} perPage={{ value: size, options: SIZES, onChange: (v) => set({ size: v }) }}
            summary={<>Showing <span className="num font-semibold text-ink">{from}–{to}</span> of <span className="num font-semibold text-ink">{result.total.toLocaleString()}</span> patients</>} />
        </>
      )}
    </Page>
  )
}
