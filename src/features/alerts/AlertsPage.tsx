import { useCallback, useRef, useState } from 'react'
import { usePatientSheet } from '@/features/patients/quick-view/context'
import { UndoToast } from './UndoToast'
import { useFlipList } from '@/hooks/useFlipList'
import { useLeavingAlerts } from './useLeavingAlerts'
import { ResolvedOverlay } from './ResolvedOverlay'
import { BellRing, CheckCheck, CircleCheck, ClipboardList, Eye, Gauge, HelpCircle, History, ShieldQuestion, SirenIcon, TrendingUp, type LucideIcon } from 'lucide-react'
import { Page } from '@/components/layout/PageContainer'
import { Button, Card, Chip, EmptyState, Field, Modal, PageHeader, PrimaryButton, Select, SeverityBadge, SimulatedBadge, Textarea, SwipeActions, type SwipeAction, LinkButton } from '@/components/ui'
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

/** Where each kind of alert is dealt with. Priority alerts are answered in a dialog, without leaving the list. */
const ACTION: Record<AlertKind, { label: string; to?: (id: string) => string }> = {
  critical: { label: 'Review priority' },
  review: { label: 'Review priority' },
  escalation: { label: 'Open patient' },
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

function StatusText({ status }: { status: AlertStatus }) {
  const Icon = status === 'resolved' ? CircleCheck : status === 'acknowledged' ? Eye : HelpCircle
  return <span className={cn('inline-flex items-center gap-1.5 whitespace-nowrap text-footnote', status === 'open' ? 'font-semibold text-ink' : 'font-medium text-ink-2')}><Icon className="size-4 text-muted" aria-hidden="true" />{STATUS_LABEL[status]}</span>
}

/** One alert as a short row: what, who, why, and the next step. Everything else is one tap away in Details. */
function AlertCard({ a, now, lead, leaving, onAcknowledge, onResolving, onGone }: { a: CenterAlert; now: number; lead: boolean; leaving: boolean; onAcknowledge: () => void; onResolving: () => void; onGone: () => void }) {
  const { resolve } = useAlertActions()
  const { peek, confirmPriority } = usePatientSheet()
  const [modal, setModal] = useState<'details' | 'resolve' | null>(null)
  const row = useRef<HTMLLIElement>(null)
  const Icon = KIND_ICON[a.kind]
  const act = ACTION[a.kind]
  const canResolve = a.status !== 'resolved' && !isDataAlert(a.kind)
  const swipe: SwipeAction[] = [
    ...(a.status === 'open' ? [{ label: 'Acknowledge', Icon: CheckCheck, onSelect: onAcknowledge, className: 'bg-sunken text-ink' }] : []),
    // Resolving still asks for a note, so a swipe can never close an alert by accident.
    ...(canResolve ? [{ label: 'Resolve', Icon: CircleCheck, onSelect: () => setModal('resolve'), className: 'bg-primary text-primary-ink' }] : []),
  ]
  const variant = lead ? 'primary' : 'secondary'
  return (
    <li ref={row} data-flip={a.id} inert={leaving}>
      <SwipeActions actions={swipe}>
      <div className="p-4 sm:px-6">
      {a.status !== 'resolved' && a.severity === 'Critical' && <span aria-hidden="true" className="absolute inset-y-0 left-0 w-[3px] bg-crit-dot" />}
      <div className="flex items-start gap-4">
        <span className="hidden size-11 shrink-0 place-items-center rounded-full bg-sunken text-ink-2 sm:grid"><Icon className="size-5" aria-hidden="true" /></span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1"><SeverityBadge level={a.severity} /><p className="text-headline text-ink">{ALERT_LABEL[a.kind]}</p></div>
            <StatusText status={a.status} />
          </div>
          <p className="mt-1 text-callout text-ink-2">
            <button type="button" aria-haspopup="dialog" onClick={() => peek(a.patientId)} className="rounded-md font-semibold text-ink underline-offset-4 hover:underline pointer-coarse:-my-[0.8125rem] pointer-coarse:py-[0.8125rem]">{a.name}</button>
            <span className="text-muted"> · {formatRelative(now, a.createdAt)}</span>
          </p>
          <p className="mt-1 text-callout text-ink">{a.description}</p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {act.to ? <LinkButton to={act.to(a.patientId)} size="sm" variant={variant}>{act.label}</LinkButton>
              : <Button size="sm" variant={variant} aria-haspopup="dialog" onClick={() => (a.kind === 'escalation' ? peek(a.patientId) : confirmPriority(a.patientId))}>{act.label}</Button>}
            {a.status === 'open' && <Button variant="secondary" size="sm" onClick={onAcknowledge} leftIcon={<CheckCheck className="size-4" />}>Acknowledge</Button>}
            <Button variant="ghost" size="sm" aria-haspopup="dialog" onClick={() => setModal('details')}>Details</Button>
          </div>
        </div>
      </div>
      </div>
      </SwipeActions>
      {leaving && <ResolvedOverlay row={row} onGone={onGone} />}
      <Modal placement="side" open={modal === 'details'} onClose={() => setModal(null)} title={ALERT_LABEL[a.kind]} description={`${a.name} · ${a.patientId}`}
        footer={canResolve ? <><Button variant="secondary" onClick={() => setModal(null)}>Close</Button><PrimaryButton onClick={() => setModal('resolve')}>Resolve</PrimaryButton></> : <Button variant="secondary" onClick={() => setModal(null)}>Close</Button>}>
        <SeverityBadge level={a.severity} />
        <p className="mt-3 text-body text-ink">{a.description}</p>
        <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-6 gap-y-3 border-t border-line pt-4 text-callout">
          <dt className="text-muted">Status</dt><dd className="font-medium text-ink">{STATUS_LABEL[a.status]}</dd>
          <dt className="text-muted">Raised</dt><dd className="font-medium text-ink">{when(a.createdAt)}</dd>
          <dt className="text-muted">Staff</dt><dd className="font-medium text-ink">{a.staff}</dd>
          {a.status === 'resolved' && a.resolvedAt && <><dt className="text-muted">Resolved</dt><dd className="font-medium text-ink">{when(a.resolvedAt)}</dd></>}
        </dl>
        {a.status !== 'resolved' && isDataAlert(a.kind) && <p className="mt-4 text-footnote text-muted">Closes when the values are verified, corrected or reviewed.</p>}
      </Modal>
      {modal === 'resolve' && <ResolveModal alert={a} onClose={() => setModal(null)} onResolve={(n) => { onResolving(); resolve(a, n); setModal(null) }} />}
    </li>
  )
}

export function AlertsPage() {
  const { snapshot } = useDemoData()
  const all = useAlertCenter()
  const [filter, setFilter] = useState<Filter>('All')
  const [kind, setKind] = useState<AlertKind | 'all'>('all')
  const [shown, setShown] = useState(PAGE)
  const [showHistory, setShowHistory] = useState(false)
  const [undo, setUndo] = useState<CenterAlert | null>(null)
  const closeHistory = useCallback(() => setShowHistory(false), [])
  const closeUndo = useCallback(() => setUndo(null), [])
  const { acknowledge, undoAcknowledge } = useAlertActions()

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
      <PageHeader title="Critical Alerts" description={`Last 24 hours · ${unack} not yet acknowledged`} badge={<SimulatedBadge />}
        actions={<Button variant="secondary" size="sm" aria-haspopup="dialog" onClick={() => setShowHistory(true)} leftIcon={<History className="size-4" aria-hidden="true" />}>History</Button>} />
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
          <ul ref={listRef} className="inset-list" aria-label="Alerts">{visible.map((a, i) => <AlertCard key={a.id} a={a} now={snapshot.now} lead={i === 0} onAcknowledge={() => { acknowledge(a); setUndo(a) }} leaving={isLeaving(a.id)} onResolving={() => keep(a.id, i)} onGone={() => release(a.id)} />)}</ul>
          <div className="flex flex-col items-center gap-3"><p className="text-callout text-muted" aria-live="polite">Showing {Math.min(shown, list.length)} of {list.length} alerts</p>{shown < list.length && <Button variant="secondary" onClick={() => setShown((n) => n + PAGE)}>Show more</Button>}</div>
        </>
      )}

      <Modal placement="side" open={showHistory} onClose={closeHistory} title="Alert history" description="Latest events, including actions taken in this session.">
        <ol className="flex flex-col gap-4 border-l-2 border-line pl-5" aria-label="Alert history">
          {history.map((h) => (
            <li key={h.id} className="text-callout">
              <p className="font-semibold text-ink">{h.action === 'created' ? 'Raised' : h.action === 'acknowledged' ? 'Acknowledged' : 'Resolved'}: {ALERT_LABEL[h.a.kind]} <span className="font-normal text-muted">· {h.a.name}</span></p>
              <p className="text-footnote text-muted">{when(h.at)} · {h.staff}{h.note ? ` · ${h.note}` : ''}</p>
            </li>
          ))}
        </ol>
      </Modal>
      {undo && <UndoToast key={undo.id} message={`Acknowledged: ${ALERT_LABEL[undo.kind].toLowerCase()} for ${undo.name}.`} onUndo={() => { undoAcknowledge(undo); setUndo(null) }} onClose={closeUndo} />}
    </Page>
  )
}
