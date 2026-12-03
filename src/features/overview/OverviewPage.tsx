import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, BellRing, ChartColumn, ListOrdered, ShieldCheck, Siren, UserPlus, type LucideIcon } from 'lucide-react'
import { Page } from '@/components/layout/PageContainer'
import { AnimatedNumber, Card, CardHeader, PageHeader, SeverityBadge, SimulatedBadge, StatusLabel } from '@/components/ui'
import { isActive, TOTAL_ROOMS, useDemoData } from '@/data/mock'
import { resolveIssues } from '@/data/mock/issues'
import { PRIORITY_RANK } from '@/lib/severity'
import { SAFETY_DISCLAIMER } from '@/lib/ml'
import { isOpen } from '@/lib/validation'
import { formatClock, formatRelative } from '@/lib/time'
import { cn } from '@/lib/cn'
import { useAlertCenter } from '@/features/alerts/useAlerts'
import { useMci } from '@/features/mci/useMci'
import { useVerification } from '@/features/verification/useVerification'

function Tile({ label, value, sub, to, tone }: { label: string; value: number | string; sub: string; to: string; tone?: string }) {
  return (
    <Link to={to} data-reveal className={cn('lift group min-w-0 rounded-xl bg-surface p-5 shadow-md hover:shadow-lg', tone)}>
      <p className="text-callout font-medium text-muted">{label}</p>
      <p className="num mt-2 text-largetitle text-ink"><AnimatedNumber value={value} /></p>
      <p className="mt-1 flex items-center justify-between gap-2 text-footnote text-muted"><span>{sub}</span><ArrowRight className="size-4 shrink-0 -translate-x-1 opacity-0 transition-[opacity,transform] transition-ios group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:opacity-100" aria-hidden="true" /></p>
    </Link>
  )
}

const ACTIONS: { to: string; label: string; text: string; Icon: LucideIcon }[] = [
  { to: '/patients/new', label: 'Register a patient', text: 'Start digital intake', Icon: UserPlus },
  { to: '/triage-queue', label: 'Open triage queue', text: 'Review ML suggestions', Icon: ListOrdered },
  { to: '/data-quality', label: 'Check data quality', text: 'Verify flagged values', Icon: ShieldCheck },
  { to: '/alerts', label: 'Critical alerts', text: 'Acknowledge and resolve', Icon: BellRing },
  { to: '/mci', label: 'MCI management', text: 'Authorised activation only', Icon: Siren },
  { to: '/analytics', label: 'Analytics and reports', text: 'Trends and export', Icon: ChartColumn },
]

export function OverviewPage() {
  const { snapshot } = useDemoData()
  const { overrides } = useVerification()
  const alerts = useAlertCenter()
  const { incident } = useMci()
  const live = useMemo(() => snapshot.encounters.filter(isActive), [snapshot])
  const waiting = live.filter((e) => e.status === 'Waiting')
  const critical = live.filter((e) => e.priority === 'Critical').length
  const treatment = live.filter((e) => e.status === 'In treatment').length
  const rooms = TOTAL_ROOMS - snapshot.zones.reduce((a, z) => a + z.occupied, 0)
  const openAlerts = alerts.filter((a) => a.status !== 'resolved')
  const openCritical = openAlerts.filter((a) => a.severity === 'Critical').length
  const openChecks = useMemo(() => live.reduce((n, e) => n + resolveIssues(e, overrides).filter((i) => isOpen(i.status)).length, 0), [live, overrides])
  const next = useMemo(() => [...live].filter((e) => e.status === 'Waiting' || e.status === 'In assessment').sort((a, b) => PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority] || a.arrivedAt - b.arrivedAt).slice(0, 5), [live])

  return (
    <Page>
      <PageHeader title="Overview" description={`A calm summary of the department. Simulated clock: ${formatClock(snapshot.now)}.`}
        badge={<SimulatedBadge />} />

      <section aria-label="Department now" className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Tile label="Waiting" value={waiting.length} sub="patients in the waiting area" to="/triage-queue" />
        <Tile label="Critical, active" value={critical} sub="Critical priority" to="/patients?priority=Critical" />
        <Tile label="In treatment" value={treatment} sub="being treated now" to="/patients" />
        <Tile label="Rooms free" value={rooms} sub={`of ${TOTAL_ROOMS} rooms`} to="/emergency" />
      </section>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        <Card className="min-w-0 lg:col-span-2">
          <CardHeader title="Next to be seen" description="Highest priority first, then longest wait." action={<Link to="/triage-queue" className="inline-flex min-h-9 items-center whitespace-nowrap text-callout font-semibold text-ink underline-offset-2 hover:underline">Open queue</Link>} />
          {next.length === 0 ? <p className="text-callout text-muted">Nobody is waiting right now.</p> : (
            <ul className="divide-y divide-line">
              {next.map((e) => (
                <li key={e.id}>
                  <Link to={`/patients/${encodeURIComponent(e.id)}`} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3 hover:bg-sunken/60">
                    <span className="min-w-0"><span className="block truncate text-callout font-semibold text-ink">{e.name}</span><span className="block truncate text-footnote text-muted">{e.complaint} · arrived {formatRelative(snapshot.now, e.arrivedAt)}</span></span>
                    <span className="flex items-center gap-4"><StatusLabel status={e.status} /><SeverityBadge level={e.priority} /></span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card className="min-w-0">
          <CardHeader title="Needs attention" />
          <ul className="space-y-3 text-callout">
            <li className="flex items-center justify-between gap-3"><Link to="/alerts" className="text-ink hover:underline">Open alerts</Link><span className="num font-semibold text-ink">{openAlerts.length}{openCritical > 0 && <span className="ml-1 font-normal text-muted">({openCritical} Critical)</span>}</span></li>
            <li className="flex items-center justify-between gap-3"><Link to="/data-quality" className="text-ink hover:underline">Values awaiting a check</Link><span className="num font-semibold text-ink">{openChecks}</span></li>
            <li className="flex items-center justify-between gap-3"><Link to="/mci" className="text-ink hover:underline">MCI status</Link><span className="font-semibold text-ink">{!incident ? 'Not active' : incident.status === 'active' ? 'Active' : 'Stood down'}</span></li>
          </ul>
        </Card>
      </div>

      <section aria-label="Quick actions">
        <h2 className="mb-4 text-title3 text-ink">Go to</h2>
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {ACTIONS.map(({ to, label, text, Icon }) => (
            <li key={to} data-reveal><Link to={to} className="lift flex items-center gap-4 rounded-xl bg-surface p-4 shadow-md hover:shadow-lg">
              <span className="grid size-11 shrink-0 place-items-center rounded-full bg-sunken text-ink-2"><Icon className="size-5" aria-hidden="true" /></span>
              <span className="min-w-0"><span className="block text-callout font-semibold text-ink">{label}</span><span className="block text-footnote text-muted">{text}</span></span>
            </Link></li>
          ))}
        </ul>
      </section>
      <p className="text-footnote text-muted">{SAFETY_DISCLAIMER} All patients and figures here are simulated.</p>
    </Page>
  )
}
