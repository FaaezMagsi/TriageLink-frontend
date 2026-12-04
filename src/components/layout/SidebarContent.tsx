import { Link, useLocation, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Activity } from 'lucide-react'
import { cn } from '@/lib/cn'
import { NAV_GROUPS, isNavActive, ROUTES } from '@/app/routes'
import { criticalCount, useDemoData } from '@/data/mock'
import { usePriorityOf } from '@/features/patients/usePriorityOf'
import { signOut } from '@/lib/session'
import { SidebarGroup } from './sidebar/SidebarGroup'
import { SidebarItem } from './sidebar/SidebarItem'
import { SidebarProfile } from './sidebar/SidebarProfile'
import { useFoldedGroups } from './sidebar/useFoldedGroups'

interface Props {
  collapsed: boolean
  /** Distinct per instance so the sliding selection never jumps between sidebar and drawer. */
  idPrefix: string
  onNavigate?: () => void
}

/** Brand, folding sections of navigation, then the signed-in person.
 *  Used by the desktop sidebar (full or icon rail) and the navigation drawer. */
export function SidebarContent({ collapsed, idPrefix, onNavigate }: Props) {
  const { pathname } = useLocation()
  const { snapshot } = useDemoData()
  const alertCount = criticalCount(snapshot, usePriorityOf())
  const navigate = useNavigate()
  const groups = useFoldedGroups(pathname)
  const countFor = (path: string) => (path === ROUTES.alerts.path ? alertCount : 0)
  const leave = () => { onNavigate?.(); signOut(); navigate(ROUTES.login.path) }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <Link
        to={ROUTES.overview.path}
        onClick={onNavigate}
        aria-label="TriageLink, go to overview"
        className={cn('flex shrink-0 items-center gap-2.5 rounded-md py-0.5 transition-[padding] transition-ios focus-visible:-outline-offset-2', collapsed ? 'px-[0.1875rem]' : 'px-[0.5625rem]')}
      >
        <span className="brand-mark grid size-10 shrink-0 place-items-center rounded-[0.75rem] text-primary-ink"><Activity className="size-5" aria-hidden="true" /></span>
        <span className={cn('whitespace-nowrap leading-tight transition-opacity transition-ios', collapsed && 'opacity-0')}>
          <span className="block text-headline text-ink">TriageLink</span>
          <span className="block text-caption text-side-label">Emergency Decision Support</span>
        </span>
      </Link>

      {/* layoutScroll: the selection stays on its row even when this list is scrolled */}
      <motion.nav layoutScroll aria-label="Main" className="mt-1.5 min-h-0 flex-1 overflow-y-auto overflow-x-hidden pb-2 [scrollbar-width:thin]">
        {NAV_GROUPS.map((g, gi) => (
          <SidebarGroup
            key={g.label}
            id={`${idPrefix}-group-${gi}`}
            label={g.label}
            first={gi === 0}
            collapsed={collapsed}
            open={groups.isOpen(g.label)}
            onToggle={() => groups.toggle(g.label)}
            count={g.items.reduce((n, i) => n + countFor(i.path), 0)}
          >
            {g.items.map((item) => (
              <SidebarItem
                key={item.path}
                item={item}
                active={isNavActive(item.path, pathname)}
                collapsed={collapsed}
                count={countFor(item.path)}
                highlightId={`${idPrefix}-active`}
                pathname={pathname}
                onNavigate={onNavigate}
              />
            ))}
          </SidebarGroup>
        ))}
      </motion.nav>

      <SidebarProfile collapsed={collapsed} onSignOut={leave} />
    </div>
  )
}
