import { Link } from 'react-router-dom'
import { BellRing, ChevronRight, ShieldCheck, Siren, Users, type LucideIcon } from 'lucide-react'
import { Card, CardHeader } from '@/components/ui'
import { inRange, isActive, useDemoData } from '@/data/mock'
import { resolveIssues } from '@/data/mock/issues'
import { isOpen } from '@/lib/validation'
import { ROUTES } from '@/app/routes'
import { useAlertCenter } from '@/features/alerts/useAlerts'
import { useMci } from '@/features/mci/useMci'
import { useVerification } from '@/features/verification/useVerification'

/** Four things to keep an eye on, each one row that opens its screen. */
export function DepartmentStatus() {
  const { snapshot } = useDemoData()
  const { overrides } = useVerification()
  const openAlerts = useAlertCenter().filter((a) => a.status !== 'resolved')
  const critical = openAlerts.filter((a) => a.severity === 'Critical').length
  const checks = snapshot.encounters.filter(isActive).reduce((n, e) => n + resolveIssues(e, overrides).filter((i) => isOpen(i.status)).length, 0)
  const { incident } = useMci()
  const rows: { to: string; label: string; sub: string; value: string; Icon: LucideIcon }[] = [
    { to: ROUTES.patients.path, label: 'Recent patients', sub: 'Arrived in the last 24 hours', value: String(inRange(snapshot, '24h').length), Icon: Users },
    { to: ROUTES.alerts.path, label: 'Open alert records', sub: `${critical > 0 ? critical : 'None'} Critical · a patient can have several`, value: String(openAlerts.length), Icon: BellRing },
    { to: ROUTES.dataQuality.path, label: 'Values to check', sub: 'Active patients', value: String(checks), Icon: ShieldCheck },
    { to: ROUTES.mci.path, label: 'MCI status', sub: 'Mass casualty incident', value: !incident ? 'Not active' : incident.status === 'active' ? 'Active' : 'Stood down', Icon: Siren },
  ]
  return (
    <Card className="h-full">
      <CardHeader title="Department status" />
      <ul className="-mx-2 flex flex-col">
        {rows.map(({ to, label, sub, value, Icon }) => (
          <li key={to} className="border-t border-line first:border-t-0">
            <Link to={to} className="group flex items-center gap-3 rounded-md px-2 py-3.5 transition-colors hover:bg-sunken">
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-sunken text-ink-2"><Icon className="size-5" aria-hidden="true" /></span>
              <span className="min-w-0 flex-1"><span className="block text-callout font-semibold text-ink">{label}</span><span className="block text-footnote text-muted">{sub}</span></span>
              <span className="num whitespace-nowrap text-callout font-semibold text-ink">{value}</span>
              <ChevronRight className="size-4 shrink-0 text-faint transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
            </Link>
          </li>
        ))}
      </ul>
    </Card>
  )
}
