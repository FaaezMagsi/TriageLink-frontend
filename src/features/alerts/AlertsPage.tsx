import { useRef, useState } from 'react'
import { useFlipList } from '@/hooks/useFlipList'
import { useLeavingAlerts } from './useLeavingAlerts'
import { ResolvedOverlay } from './ResolvedOverlay'
import { Link } from 'react-router-dom'
import { BellRing, CheckCheck, CircleCheck, ClipboardList, Eye, Gauge, HelpCircle, History, ShieldQuestion, SirenIcon, TrendingUp, type LucideIcon } from 'lucide-react'
import { Page } from '@/components/layout/PageContainer'
import { Button, Card, CardHeader, Chip, EmptyState, Field, Modal, PageHeader, PrimaryButton, Select, SeverityBadge, SimulatedBadge, Textarea, SwipeActions, type SwipeAction } from '@/components/ui'
import { ALERT_KINDS, ALERT_LABEL, isDataAlert, type AlertKind, type AlertStatus, type CenterAlert } from '@/data/mock/alerts-center'
import { useDemoData } from '@/data/mock'
import { formatClock, formatDay, formatRelative } from '@/lib/time'
import { cn } from '@/lib/cn'
import { useAlertActions, useAlertCenter } from './useAlerts'

const KIND_ICON: Record<AlertKind, LucideIcon> = { critical: SirenIcon, vitals: Gauge, missing: ClipboardList, unverified: ShieldQuestion, review: Eye, escalation: TrendingUp }
const STATUS_LABEL: Record<AlertStatus, string> = { open: 'Open', acknowledged: 'Acknowledged', resolved: 'Resolved' }
const FILTERS = ['All', 'Critical', 'High', 'Moderate', 'Resolved'] as const
type Filter = (typeof FILTERS)[number]
const PAGE = 10
const when = (at: number) => `${formatDay(at)}, ${formatClock(at)}`

const ACTION: Record<AlertKind, { label: string; to: (id: string) => string }> = {
  critical: { label: 'Open ML assessment', to: (id) => `/ml-triage/${encodeURIComponent(id)}` },
  review: { label: 'Open assessment', to: (id) => `/ml-triage/${encodeURIComponent(id)}` },
  escalation: { label: 'Open patient', to: (id) => `/patients/${encodeURIComponent(id)}` },
  vitals: { label: 'Review vital signs', to: (id) => `/patients/${encodeURIComponent(id)}?tab=initial` },
  unverified: { label: 'Verify values', to: (id) => `/patients/${encodeURIComponent(id)}?tab=quality` },
  missing: { label: 'Add or review values', to: (id) => `/patients/${encodeURIComponent(id)}?tab=quality` },
}

function ResolveModal({ alert, onClose, onResolve }: { alert: CenterAlert; onClose: () => void; onResolve: (note: string) => void }) {
  const [note, setNote] = useState('')
  const [tried, setTried] = useState(false)
  return (
    <Modal open onClose={onClose} title="Resolve alert" description={`${ALERT_LABEL[alert.kind]} for ${alert.name}. The note is kept in the alert history.`}
      footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><PrimaryButton onClick={() => { setTried(true); if (note.trim().length >= 5) onResolve(note.trim()) }}>Resolve alert</PrimaryButton></>}>
      <Field label="What was done?" error={tried && note.trim().length < 5 ? 'Add a short note, for example "doctor at bedside".' : undefined}>{(p) => <Textarea {...p} rows={3} value={note} onChange={(e) => setNote(e.target.value)} />}</Field>
    </Modal>
  )
}

function AlertCard({ a, now, leaving, onResolving, onGone }: { a: CenterAlert; now: number; leaving: boolean; onResolving: () => void; onGone: () => void }) {
  const { acknowledge, resolve } = useAlertActions()
  const [modal, setModal] = useState(false)
  const row = useRef<HTMLLIElement>(null)
  const Icon = KIND_ICON[a.kind]
  const act = ACTION[a.kind]
  const swipe: SwipeAction[] = [
    ...(a.status === 'open' ? [{ label: 'Acknowledge', Icon: CheckCheck, onSelect: () => acknowledge(a.id), className: 'bg-sunken text-ink' }] : []),
    // Resolving still asks for a note, so a swipe can never close an alert by accident.
    ...(a.status !== 'resolved' && !isDataAlert(a.kind) ? [{ label: 'Resolve', Icon: CircleCheck, onSelect: () => setModal(true), className: 'bg-primary text-primary-ink' }] : []),
  ]
  return (
    <li ref={row} data-flip={a.id} inert={leaving}>
      <SwipeActions actions={swipe}>
      <div className="p-4 sm:p-6">
      {a.status !== 'resolved' && a.severity === 'Critical' && <span aria-hidden="true" className="absolute inset-y-0 left-0 w-[3px] bg-crit-dot" />}
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
        <div className="flex min-w-0 items-start gap-4">
          <span className="grid size-11 shrink-0 place-items-center rounded-full bg-sunken text-ink-2"><Icon className="size-5" aria-hidden="true" /></span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1"><SeverityBadge level={a.severity} /><p className="text-headline text-ink">{ALERT_LABEL[a.kind]}</p></div>
            <p className="mt-1 text-callout text-ink-2"><Link to={`/patients/${encodeURIComponent(a.patientId)}`} className="font-semibold text-ink hover:underline">{a.name}</Link> <span className="num text-muted">{a.patientId}</span></p>
            <p className="mt-2 text-callout text-ink">{a.description}</p>
          </div>
        </div>
        <span className={cn('inline-flex items-center gap-1.5 whitespace-nowrap text-callout', a.status === 'open' ? 'font-semibold text-ink' : 'font-medium text-ink-2')}>
          {a.status === 'resolved' ? <CircleCheck className="size-4 text-muted" aria-hidden="true" /> : a.status === 'acknowledged' ? <Eye className="size-4 text-muted" aria-hidden="true" /> : <HelpCircle className="size-4 text-muted" aria-hidden="true" />}{STATUS_LABEL[a.status]}
        </span>
      </div>
      <dl className="mt-4 grid grid-cols-1 gap-x-6 gap-y-2 text-footnote sm:grid-cols-3">
        <div><dt className="text-muted">Raised</dt><dd className="font-medium text-ink">{when(a.createdAt)} <span className="font-normal text-muted">({formatRelative(now, a.createdAt)})</span></dd></div>
        <div><dt className="text-muted">Responsible staff</dt><dd className="font-medium text-ink">{a.staff}</dd></div>
        <div><dt className="text-muted">{a.status === 'resolved' ? 'Resolved' : 'Current status'}</dt><dd className="font-medium text-ink">{a.status === 'resolved' && a.resolvedAt ? when(a.resolvedAt) : STATUS_LABEL[a.status]}</dd></div>
      </dl>
      <div className="mt-5 flex flex-wrap items-center gap-3">
        <Link to={act.to(a.patientId)} className="inline-flex h-10 items-center rounded-md bg-primary px-5 text-callout font-semibold text-primary-ink hover:opacity-90">{act.label}</Link>
        {a.status === 'open' && <Button variant="secondary" size="sm" onClick={() => acknowledge(a.id)} leftIcon={<CheckCheck className="size-4" />}>Acknowledge</Button>}
        {a.status !== 'resolved' && !isDataAlert(a.kind) && <Button variant="secondary" size="sm" onClick={() => setModal(true)}>Resolve</Button>}
        {a.status !== 'resolved' && isDataAlert(a.kind) && <span className="text-footnote text-muted">Closes when the values are verified, corrected or reviewed.</span>}
      </div>
      </div>
      </SwipeActions>
      {leaving && <ResolvedOverlay row={row} onGone={onGone} />}
      {modal && <ResolveModal alert={a} onClose={() => setModal(false)} onResolve={(n) => { onResolving(); resolve(a.id, n); setModal(false) }} />}
    </li>
  )
}

export function AlertsPage() {
  const { snapshot } = useDemoData()
  const all = useAlertCenter()
  const [filter, setFilter] = useState<Filter>('All')
  const [kind, setKind] = useState<AlertKind | 'all'>('all')
  const [shown, setShown] = useState(PAGE)

  const active = all.filter((a) => a.status !== 'resolved')
  const count = (f: Filter) => f === 'All' ? active.length : f === 'Resolved' ? all.length - active.length : active.filter((a) => a.severity === f).length
  const list = all.filter((a) => (filter === 'Resolved' ? a.status === 'resolved' : a.status !== 'resolved' && (filter === 'All' || a.severity === filter))).filter((a) => kind === 'all' || a.kind === kind)
  const history = all.flatMap((a) => a.events.map((e) => ({ ...e, a }))).sort((x, y) => y.at - x.at).slice(0, 20)
  const unack = active.filter((a) => a.status === 'open').length
  const { rows, isLeaving, keep, release } = useLeavingAlerts(list, all)
  const visible = rows.slice(0, shown)
  // An alert raised while you are watching drops in from above and is highlighted once.
  const [openedAt] = useState(() => snapshot.now)
  const listRef = useFlipList<HTMLUListElement>({
    enterFrom: -16,
    onNew: (el, id) => { if (all.some((a) => a.id === id && a.createdAt > openedAt && a.severity === 'Critical')) el.classList.add('animate-flash') },
  })

  return (
    <Page>
      <PageHeader title="Critical Alerts" description="Alerts from the last 24 hours that need a person to look." badge={<SimulatedBadge />} />
      <div className="grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-4">
        {([['Active alerts', active.length, 'not resolved'], ['Critical', active.filter((a) => a.severity === 'Critical').length, 'active'], ['Not yet acknowledged', unack, 'open'], ['Resolved', all.length - active.length, 'last 24 hours']] as const).map(([l, n, h]) => (
          <Card key={l} padding="md"><p className="text-callout text-muted">{l}</p><p className="num mt-2 text-largetitle text-ink">{n}</p><p className="mt-1 text-footnote text-muted">{h}</p></Card>
        ))}
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter alerts">
          {FILTERS.map((f) => <Chip key={f} pressed={filter === f} aria-pressed={filter === f} onClick={() => { setFilter(f); setShown(PAGE) }}>{f} <span className="num ml-1 opacity-80">{count(f)}</span></Chip>)}
        </div>
        <div className="w-full sm:w-72"><Select aria-label="Filter by alert type" value={kind} onChange={(e) => { setKind(e.target.value as AlertKind | 'all'); setShown(PAGE) }} className="h-11 text-callout"><option value="all">All alert types</option>{ALERT_KINDS.map((k) => <option key={k} value={k}>{ALERT_LABEL[k]}</option>)}</Select></div>
      </div>

      {rows.length === 0 ? (
        <Card><EmptyState icon={<BellRing className="size-6" aria-hidden="true" />} title={filter === 'Resolved' ? 'No resolved alerts yet' : 'No alerts here'} description={filter === 'Resolved' ? 'Resolved alerts appear here with who closed them.' : 'Nothing needs attention for this filter. Try another one.'} /></Card>
      ) : (
        <>
          <ul ref={listRef} className="inset-list" aria-label="Alerts">{visible.map((a, i) => <AlertCard key={a.id} a={a} now={snapshot.now} leaving={isLeaving(a.id)} onResolving={() => keep(a.id, i)} onGone={() => release(a.id)} />)}</ul>
          <div className="flex flex-col items-center gap-3"><p className="text-callout text-muted" aria-live="polite">Showing {Math.min(shown, list.length)} of {list.length} alerts</p>{shown < list.length && <Button variant="secondary" onClick={() => setShown((n) => n + PAGE)}>Show more</Button>}</div>
        </>
      )}

      <Card padding="lg">
        <CardHeader title="Alert history" description="Latest events across all alerts, including actions taken in this session." action={<History className="size-5 text-muted" aria-hidden="true" />} />
        <ol className="flex flex-col gap-4 border-l-2 border-line pl-5" aria-label="Alert history">
          {history.map((h) => (
            <li key={h.id} className="text-callout">
              <p className="font-semibold text-ink">{h.action === 'created' ? 'Raised' : h.action === 'acknowledged' ? 'Acknowledged' : 'Resolved'}: {ALERT_LABEL[h.a.kind]} <span className="font-normal text-muted">· {h.a.name}</span></p>
              <p className="text-footnote text-muted">{when(h.at)} · {h.staff}{h.note ? ` · ${h.note}` : ''}</p>
            </li>
          ))}
        </ol>
      </Card>
    </Page>
  )
}
