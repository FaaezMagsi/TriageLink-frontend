import { Link, useLocation, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Activity, LogOut } from 'lucide-react'
import { cn } from '@/lib/cn'
import { NAV_GROUPS, isNavActive, ROUTES } from '@/app/routes'
import { DEMO_USER } from '@/data/demo'
import { criticalCount, useDemoData } from '@/data/mock'
import { usePriorityOf } from '@/features/patients/usePriorityOf'
import { Avatar, Icon, IconButton, Tooltip } from '@/components/ui'
import { spring } from '@/design/motion'

interface Props {
  collapsed: boolean
  /** Distinct per instance so the sliding highlight never jumps between sidebar and drawer. */
  idPrefix: string
  onNavigate?: () => void
}

/** Brand, grouped navigation (two levels at most), then the signed-in person and Sign out.
 *  Used by the desktop sidebar (full or icon rail) and the navigation drawer. */
export function SidebarContent({ collapsed, idPrefix, onNavigate }: Props) {
  const { pathname } = useLocation()
  const { snapshot } = useDemoData()
  const alertCount = criticalCount(snapshot, usePriorityOf())
  const navigate = useNavigate()
  const fade = cn('overflow-hidden whitespace-nowrap transition-[opacity,max-width] transition-ios', collapsed ? 'max-w-0 opacity-0' : 'max-w-48 opacity-100')
  const signOut = () => { onNavigate?.(); navigate(ROUTES.login.path) }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <Link
        to={ROUTES.overview.path}
        onClick={onNavigate}
        aria-label="TriageLink, go to overview"
        className={cn('flex items-center gap-3 rounded-md px-1 py-1', collapsed && 'justify-center')}
      >
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary text-primary-ink"><Activity className="size-5" aria-hidden="true" /></span>
        <span className={cn('leading-tight', fade)}>
          <span className="block text-headline text-ink">TriageLink</span>
          <span className="block text-footnote text-muted">Emergency Decision Support</span>
        </span>
      </Link>

      <nav aria-label="Main" className="mt-5 min-h-0 flex-1 overflow-y-auto overflow-x-hidden pb-3 [scrollbar-width:thin]">
        {NAV_GROUPS.map((g, gi) => (
          <div key={g.label} className={cn(gi > 0 && 'mt-4')}>
            {/* Group titles hide in the rail; a hairline keeps the grouping visible */}
            {gi > 0 && collapsed && <div role="separator" className="mx-3 mb-3 h-px bg-line" />}
            <p id={`${idPrefix}-group-${gi}`} className={cn('px-3 text-footnote font-semibold text-muted transition-[opacity,height,margin] transition-ios', collapsed ? 'mb-0 h-0 overflow-hidden opacity-0' : 'mb-1 h-5 opacity-100')}>{g.label}</p>
            <ul aria-labelledby={`${idPrefix}-group-${gi}`} className="flex flex-col gap-nav-gap">
              {g.items.map(({ path, title, Icon: Glyph }) => {
                const active = isNavActive(path, pathname)
                const showAlerts = path === ROUTES.alerts.path && alertCount > 0
                return (
                  <li key={path}>
                    <Tooltip label={title} side="right" disabled={!collapsed} className="flex w-full">
                      <Link
                        to={path}
                        onClick={onNavigate}
                        aria-current={active ? 'page' : undefined}
                        aria-label={collapsed ? (showAlerts ? `${title}, ${alertCount} critical` : title) : undefined}
                        className={cn(
                          'relative flex h-nav-row w-full items-center gap-3 rounded-md px-3 text-callout font-medium transition-[color,background-color,transform] active:scale-[0.97]',
                          collapsed && 'justify-center px-0',
                          active ? 'font-semibold text-ink' : 'text-ink-2 hover:bg-accent-tint hover:text-ink active:bg-accent-tint-hover',
                        )}
                      >
                        {active && <motion.span layoutId={`${idPrefix}-active`} transition={spring} className="absolute inset-0 rounded-md bg-accent-tint-hover" aria-hidden="true" />}
                        <Icon as={Glyph} filled={active} className="relative size-5 shrink-0" />
                        <span className={cn('relative', fade, collapsed && 'hidden')}>{title}</span>
                        {showAlerts && (
                          <>
                            <span key={alertCount} aria-hidden="true" className={cn('animate-pop num relative ml-auto grid min-w-6 place-items-center rounded-full bg-crit-solid px-1.5 text-caption font-semibold leading-6 text-on-crit-solid', collapsed && 'absolute right-1 top-1 ml-0 min-w-[1.125rem] px-0 leading-[1.125rem]')}>{alertCount}</span>
                            {!collapsed && <span className="sr-only">, {alertCount} critical</span>}
                          </>
                        )}
                      </Link>
                    </Tooltip>
                  </li>
                )
              })}
            </ul>
          </div>
        ))}
      </nav>

      {/* The signed-in person. Demo only: signing out returns to the sign-in screen. */}
      <div className="mt-2 border-t border-line pt-3">
        <div className={cn('flex items-center', collapsed ? 'flex-col gap-2' : 'gap-2.5')}>
          <Avatar name={DEMO_USER.name} size="sm" status={DEMO_USER.status} />
          <div className={cn('min-w-0 flex-1', fade, collapsed && 'hidden')}>
            <div className="truncate text-callout font-semibold text-ink">{DEMO_USER.name}</div>
            <div className="truncate text-footnote text-muted">{DEMO_USER.role}</div>
          </div>
          <Tooltip label="Sign out" side={collapsed ? 'right' : 'top'}>
            <IconButton label="Sign out" icon={<LogOut />} variant="plain" size="sm" onClick={signOut} />
          </Tooltip>
        </div>
      </div>
    </div>
  )
}
