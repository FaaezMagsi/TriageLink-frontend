import { Link, useLocation } from 'react-router-dom'
import { motion } from 'framer-motion'
import { spring } from '@/design/motion'
import { Ellipsis, type LucideIcon } from 'lucide-react'
import { cn } from '@/lib/cn'
import { ROUTES, isNavActive } from '@/app/routes'
import { Icon as Glyph } from '@/components/ui'
import { criticalCount, useDemoData } from '@/data/mock'
import { usePriorityOf } from '@/features/patients/usePriorityOf'

/** The four sections used most during a shift. Single-word labels keep the bar legible (tab-bars.md).
 *  Everything else lives behind More, which opens the full navigation. */
const TABS: { path: string; label: string; Icon: LucideIcon }[] = [
  { path: ROUTES.overview.path, label: 'Overview', Icon: ROUTES.overview.Icon },
  { path: ROUTES.triageQueue.path, label: 'Queue', Icon: ROUTES.triageQueue.Icon },
  { path: ROUTES.alerts.path, label: 'Alerts', Icon: ROUTES.alerts.Icon },
  { path: ROUTES.patients.path, label: 'Patients', Icon: ROUTES.patients.Icon },
]

/** Shared between the tabs, so it travels from the old one to the new one. */
const Pill = () => <motion.span layoutId="tabbar-pill" transition={spring} className="absolute inset-0 rounded-full bg-accent-tint-hover" aria-hidden="true" />

/** A selected tab's symbol turns solid, as in an iOS tab bar. The queue symbol is only lines, so it gets heavier instead. */
const solid = (Glyph: LucideIcon) => (Glyph === ROUTES.triageQueue.Icon ? 'glyph-heavy' : 'glyph-solid')

const ITEM = 'flex h-16 w-full flex-col items-center justify-center gap-0.5 text-caption font-medium transition-colors'

/** Phone navigation. Always visible, so people never lose track of where they are. Hidden from 768 px up. */
export function TabBar({ onMore }: { onMore: () => void }) {
  const { pathname } = useLocation()
  const { snapshot } = useDemoData()
  const alerts = criticalCount(snapshot, usePriorityOf())
  const inTabs = TABS.some((t) => isNavActive(t.path, pathname))

  return (
    <nav aria-label="Primary" className="fixed inset-x-0 bottom-0 z-40 border-t border-line pb-[env(safe-area-inset-bottom)] glass-bar md:hidden">
      <ul className="mx-auto grid max-w-lg grid-cols-5">
        {TABS.map(({ path, label, Icon }) => {
          const active = isNavActive(path, pathname)
          const badge = path === ROUTES.alerts.path && alerts > 0
          return (
            <li key={path}>
              <Link to={path} aria-current={active ? 'page' : undefined} aria-label={badge ? `${label}, ${alerts} critical` : undefined} className={cn(ITEM, active ? 'text-ink' : 'text-muted active:text-ink')}>
                <span className="relative grid h-8 w-14 place-items-center rounded-full">
                  {active && <Pill />}
                  <Glyph as={Icon} filled={active} className={cn('relative size-[22px]', solid(Icon))} />
                  {badge && <span key={alerts} aria-hidden="true" className="animate-pop num absolute -right-0.5 top-0 grid min-w-[1.125rem] place-items-center rounded-full bg-crit-solid px-1 text-caption font-semibold leading-[1.125rem] text-on-crit-solid ring-2 ring-[var(--bg)]">{alerts}</span>}
                </span>
                {label}
              </Link>
            </li>
          )
        })}
        <li>
          <button type="button" onClick={onMore} aria-haspopup="dialog" className={cn(ITEM, !inTabs ? 'text-ink' : 'text-muted active:text-ink')}>
            <span className="relative grid h-8 w-14 place-items-center rounded-full">{!inTabs && <Pill />}<Glyph as={Ellipsis} filled={!inTabs} className="glyph-solid relative size-[22px]" /></span>
            More
          </button>
        </li>
      </ul>
    </nav>
  )
}
