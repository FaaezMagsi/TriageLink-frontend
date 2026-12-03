import { useMemo } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useAppNavigate } from '@/app/view-transition'
import { useFlipList } from '@/hooks/useFlipList'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import { ChevronLeft, ChevronRight, ListOrdered, SearchX } from 'lucide-react'
import { Page } from '@/components/layout/PageContainer'
import { Button, Card, EmptyState, PageHeader, SearchInput, Select, StatusLabel, Table, TableWrap, TBody, TD, TH, THead, TR, SimulatedBadge, FilterButton, FilterGroup, PrioritySegment, type AppliedFilter } from '@/components/ui'
import { useDemoData, type PatientStatus } from '@/data/mock'
import { ML_STATE_META, type MlState } from '@/lib/ml'
import { formatClock, formatDay } from '@/lib/time'
import { SEVERITIES, type Severity } from '@/types/triage'
import { ConfirmedPriority, MlCategory, MlCategoryStacked, SafetyDisclaimer } from '@/components/ml/ml-badges'
import { cn } from '@/lib/cn'
import { PatientDataFlag } from '@/components/validation/badges'
import { VitalSummary } from '@/components/ml/VitalSummary'
import { useTriageResolver } from '@/features/ml/useMl'
import { HELD_PRIORITY, QUEUE_ML_STATES, QUEUE_SORTS, QUEUE_STATUSES, QUEUE_VIEWS, effectivePriority, inView, queryQueue, type QueueRow, type QueueSort, type QueueView } from './queue'

const SIZES = [10, 25, 50]
const mlLink = (id: string) => `/ml-triage/${encodeURIComponent(id)}`

const URGENT_FIRST = [...SEVERITIES].reverse()

/** Says why a patient with no priority sits among the High ones. Words only: it is not a priority anyone assigned. */
const HeldNote = () => <span className="block whitespace-nowrap text-footnote font-semibold text-ink">Held at {HELD_PRIORITY}</span>

/** Active patients with the ML category and the clinician-confirmed priority side by side, never merged. */
export function TriageQueuePage() {
  const { snapshot } = useDemoData()
  const resolve = useTriageResolver()
  const navigate = useAppNavigate()
  // The full search hint only where the field can hold it: not on phones, and not where it first shares a row with the filters.
  const roomy = useMediaQuery('(min-width: 640px) and (max-width: 1399px), (min-width: 1500px)')
  const tableRows = useFlipList<HTMLTableSectionElement>()
  const cardRows = useFlipList<HTMLUListElement>()
  const [params, setParams] = useSearchParams()

  const q = params.get('q') ?? ''
  const priorities = (params.get('priority') ?? '').split(',').filter((p): p is Severity => (SEVERITIES as readonly string[]).includes(p))
  const status = (QUEUE_STATUSES as string[]).includes(params.get('status') ?? '') ? (params.get('status') as PatientStatus) : 'all'
  const ml = (QUEUE_ML_STATES as string[]).includes(params.get('ml') ?? '') ? (params.get('ml') as MlState) : 'all'
  const sort = (QUEUE_SORTS.some((s) => s.value === params.get('sort')) ? params.get('sort') : 'urgency') as QueueSort
  const view = (QUEUE_VIEWS as readonly string[]).includes(params.get('show') ?? '') ? (params.get('show') as QueueView) : 'all'
  const size = SIZES.includes(Number(params.get('size'))) ? Number(params.get('size')) : 10

  const all = useMemo<QueueRow[]>(() => snapshot.encounters.filter((e) => e.status !== 'Discharged').map((e) => ({ e, ...resolve(e) })), [snapshot, resolve])
  const result = queryQueue(all, { view, q, priorities, status, ml, sort, page: Number(params.get('page')) || 1, size }, snapshot.now)

  const set = (patch: Record<string, string | null>, resetPage = true) => {
    const next = new URLSearchParams(params)
    for (const [k, v] of Object.entries(patch)) { if (v == null || v === '' || v === 'all') next.delete(k); else next.set(k, v) }
    if (resetPage) next.delete('page')
    setParams(next, { replace: true })
  }
  const toggle = (p: Severity) => set({ priority: (priorities.includes(p) ? priorities.filter((x) => x !== p) : [...priorities, p]).join(',') })
  const filtered = view !== 'all' || q !== '' || priorities.length > 0 || status !== 'all' || ml !== 'all'
  const applied: AppliedFilter[] = [
    ...(sort !== 'urgency' ? [{ label: `Sorted by: ${QUEUE_SORTS.find((s) => s.value === sort)!.label}`, onRemove: () => set({ sort: null }) }] : []),
    ...(status !== 'all' ? [{ label: `Status: ${status}`, onRemove: () => set({ status: null }) }] : []),
    ...(ml !== 'all' ? [{ label: `ML: ${ML_STATE_META[ml].label}`, onRemove: () => set({ ml: null }) }] : []),
    ...(priorities.length > 1 ? [{ label: `Priority: ${priorities.join(', ')}`, onRemove: () => set({ priority: null }) }] : []),
  ]
  const from = result.total === 0 ? 0 : (result.page - 1) * size + 1
  const to = Math.min(result.total, result.page * size)
  const count = (v: QueueView) => all.filter((r) => inView(r, v)).length
  const unconfirmed = count('unconfirmed')
  const held = count('held')
  const figures: [QueueView, string, number, string][] = [
    ['all', 'In queue', all.length, 'active patients'],
    ['unconfirmed', 'Not confirmed', unconfirmed, `${unconfirmed - held} with an ML category · ${held} without`],
    ['held', `Held at ${HELD_PRIORITY}`, held, 'no usable priority yet'],
    ['confirmed', 'Clinician-confirmed', count('confirmed'), 'priorities set'],
  ]
  const wait = (r: QueueRow) => `${Math.max(0, Math.round((snapshot.now - r.e.arrivedAt) / 60000))} min`

  return (
    <Page>
      <PageHeader title="Triage Queue" description="Active patients. The ML category and the clinician-confirmed priority are shown separately." badge={<SimulatedBadge label="Simulated ML" />} />
      <div className="flex flex-col gap-3 sm:gap-4">
      <SafetyDisclaimer className="py-2 text-footnote" />
      <div role="group" aria-label="Show patients" className="grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-4">
        {figures.map(([v, l, n, h]) => (
          <button key={v} type="button" aria-pressed={view === v} onClick={() => set({ show: v === view ? null : v })} className={cn('flex min-h-14 flex-col justify-center rounded-lg border-2 bg-surface px-3 py-2 text-left shadow-sm transition-colors hover:bg-sunken sm:px-4', view === v ? 'border-accent-ink' : 'border-transparent')}>
            <span className="flex flex-wrap items-baseline gap-x-2"><span className="num text-title2 text-ink">{n}</span><span className="text-footnote font-semibold text-ink sm:text-callout">{l}</span></span>
            <span className="hidden text-footnote text-muted sm:block">{h}</span>
          </button>
        ))}
      </div>

      <section aria-label="Search and filters" className="flex flex-col gap-3 min-[1400px]:flex-row min-[1400px]:flex-wrap min-[1400px]:items-center">
        <div className="flex min-w-0 flex-wrap items-center gap-3 min-[1400px]:flex-1">
          <SearchInput value={q} onValueChange={(v) => set({ q: v })} placeholder={roomy ? 'Search by name, ID, complaint or staff' : 'Search'} aria-label="Search the triage queue" className="min-w-0 flex-1 lg:max-w-md" />
          <FilterButton
            count={applied.length}
            applied={applied}
            resultLabel={`${result.total} ${result.total === 1 ? 'patient' : 'patients'}`}
            onReset={() => set({ status: null, ml: null, priority: null, sort: null })}
          >
            <FilterGroup title="Priority" note="Choose one or more. Filters use the clinician-confirmed priority when there is one, otherwise the ML category. Patients with no usable ML result are held at High until a clinician confirms: they are ordered and filtered with High, so they are never pushed to the bottom." options={URGENT_FIRST.map((p) => ({ value: p, label: p }))} selected={priorities} onPick={toggle} />
            <FilterGroup title="Workflow status" options={[{ value: 'all', label: 'All' }, ...QUEUE_STATUSES.map((s) => ({ value: s as string, label: s as string }))]} selected={[status]} onPick={(v) => set({ status: v })} />
            <FilterGroup title="ML state" options={[{ value: 'all', label: 'All' }, ...QUEUE_ML_STATES.map((s) => ({ value: s as string, label: ML_STATE_META[s].label }))]} selected={[ml]} onPick={(v) => set({ ml: v })} />
            <FilterGroup title="Sort by" options={QUEUE_SORTS} selected={[sort]} onPick={(v) => set({ sort: v === 'urgency' ? null : v })} />
          </FilterButton>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <PrioritySegment selected={priorities} onChange={(next) => set({ priority: next.join(',') })} />
          {filtered && <Button variant="ghost" size="sm" onClick={() => setParams(new URLSearchParams(), { replace: true })}>Clear filters</Button>}
        </div>
      </section>
      </div>

      {result.total === 0 ? (
        <Card><EmptyState icon={filtered ? <SearchX className="size-6" aria-hidden="true" /> : <ListOrdered className="size-6" aria-hidden="true" />} title="No patients match" description="Try a different search, or clear a filter." action={<Button variant="secondary" onClick={() => setParams(new URLSearchParams(), { replace: true })}>Clear filters</Button>} /></Card>
      ) : (
        <>
          {/* Wide screens: table, which fits without sideways scrolling. Phones and tablets: cards. */}
          <TableWrap tabIndex={undefined} className="hidden overflow-visible xl:block">
            <Table className="min-w-0 [--space-row-x:0.5rem] min-[1400px]:[--space-row-x:0.625rem] [&_tbody_a]:scroll-mt-32 [&_th]:sticky [&_th]:top-[var(--topbar-bottom)] [&_th]:z-10 [&_th]:border-b-0 [&_th]:bg-surface [&_th]:shadow-[0_1px_0_var(--separator)] [&_th:first-child]:rounded-tl-xl [&_th:last-child]:rounded-tr-xl">
              <caption className="sr-only">Triage queue</caption>
              <THead><TR>{['Patient', 'Chief complaint', 'Arrival', 'Vital signs', 'ML category', 'Clinician-confirmed', 'Data check', 'Workflow status'].map((h) => <TH key={h} className={cn(h === 'Arrival' && 'hidden 2xl:table-cell')}>{h}</TH>)}</TR></THead>
              <TBody ref={tableRows}>
                {result.rows.map((r) => (
                  <TR key={r.e.id} data-flip={r.e.id} data-hero-row={r.e.id} interactive onClick={(ev) => navigate(mlLink(r.e.id), ev.currentTarget)}>
                    <TD className="whitespace-nowrap">
                      <Link to={mlLink(r.e.id)} onClick={(ev) => ev.stopPropagation()} className="group/patient flex min-h-11 flex-col justify-center rounded-sm">
                        <span data-hero="name" className="w-fit font-semibold text-ink group-hover/patient:underline">{r.e.name}</span>
                        <span className="num text-footnote text-muted">{r.e.id} · {r.entered.age ?? '–'}</span>
                        {/* Below 1536px the arrival column folds in here, so the table fits and rows keep one height. */}
                        <span className="num text-footnote text-muted 2xl:hidden" title={`Arrived ${formatDay(r.e.arrivedAt)}, ${formatClock(r.e.arrivedAt)}`}>waiting {wait(r)}</span>
                      </Link>
                    </TD>
                    <TD className="max-w-[12rem]"><span className="line-clamp-2" title={r.e.complaint}>{r.e.complaint}</span></TD>
                    <TD className="hidden whitespace-nowrap 2xl:table-cell"><span className="num block">{formatDay(r.e.arrivedAt)}, {formatClock(r.e.arrivedAt)}</span><span className="block text-footnote text-muted">waiting {wait(r)}</span></TD>
                    <TD><VitalSummary entered={r.entered} issues={r.issues} columns /></TD>
                    <TD className="min-w-[11rem]">{r.ml.predicted ? <MlCategoryStacked category={r.ml.predicted} state={r.ml.state} /> : <><MlCategory category={null} state={r.ml.state} />{!effectivePriority(r) && <HeldNote />}</>}</TD>
                    <TD><ConfirmedPriority decision={r.decision} differs={r.differs} /></TD>
                    <TD><PatientDataFlag summary={r.summary} className="whitespace-normal" /></TD>
                    <TD><StatusLabel status={r.e.status} className="whitespace-normal" /><span className="mt-1 block text-footnote text-muted">{r.e.doctor ?? 'Not assigned'}</span></TD>
                  </TR>
                ))}
              </TBody>
            </Table>
          </TableWrap>

          <ul ref={cardRows} className="inset-list xl:hidden">
            {result.rows.map((r) => (
              <li key={r.e.id} data-flip={r.e.id} data-hero-row={r.e.id}>
                <Link to={mlLink(r.e.id)} className="block p-4 transition-colors focus-visible:outline-offset-[-2px] active:bg-sunken">
                  <div className="flex items-start justify-between gap-3"><div className="min-w-0"><p data-hero="name" className="w-fit max-w-full truncate text-headline text-ink">{r.e.name}</p><p className="num text-footnote text-muted">{r.e.id} · {r.entered.age ?? '–'} · waiting {wait(r)}</p></div><StatusLabel status={r.e.status} className="text-footnote" /></div>
                  <p className="mt-3 text-callout text-ink">{r.e.complaint}</p>
                  <div className="mt-2"><VitalSummary entered={r.entered} issues={r.issues} /></div>
                  <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-line pt-4 text-footnote">
                    <div><dt className="text-muted">ML category</dt><dd className="mt-1"><MlCategory category={r.ml.predicted} state={r.ml.state} />{!effectivePriority(r) && <HeldNote />}</dd></div>
                    <div><dt className="text-muted">Clinician-confirmed</dt><dd className="mt-1"><ConfirmedPriority decision={r.decision} differs={r.differs} /></dd></div>
                  </dl>
                  {r.summary.state !== 'clean' && <div className="mt-3"><PatientDataFlag summary={r.summary} /></div>}
                  <p className="mt-2 text-footnote text-muted">{r.e.doctor ?? 'No staff assigned'}</p>
                </Link>
              </li>
            ))}
          </ul>

          <nav aria-label="Pagination" className="flex flex-col items-center justify-between gap-4 sm:flex-row">
            <p className="text-callout text-muted" aria-live="polite">Showing <span className="num font-semibold text-ink">{from}–{to}</span> of <span className="num font-semibold text-ink">{result.total}</span> patients</p>
            <div className="flex flex-wrap items-center justify-center gap-2">
              <button type="button" aria-label="Previous page" disabled={result.page === 1} onClick={() => set({ page: String(result.page - 1) }, false)} className="grid size-11 place-items-center rounded-full bg-surface shadow-sm hover:bg-sunken disabled:opacity-40"><ChevronLeft className="size-5" aria-hidden="true" /></button>
              <span className="num px-2 text-callout text-ink-2">Page {result.page} of {result.pages}</span>
              <button type="button" aria-label="Next page" disabled={result.page === result.pages} onClick={() => set({ page: String(result.page + 1) }, false)} className="grid size-11 place-items-center rounded-full bg-surface shadow-sm hover:bg-sunken disabled:opacity-40"><ChevronRight className="size-5" aria-hidden="true" /></button>
              <div className="w-36 sm:ml-2"><Select aria-label="Rows per page" value={String(size)} onChange={(e) => set({ size: e.target.value })} className="h-11 text-callout">{SIZES.map((n) => <option key={n} value={n}>{n} / page</option>)}</Select></div>
            </div>
          </nav>
        </>
      )}
    </Page>
  )
}
