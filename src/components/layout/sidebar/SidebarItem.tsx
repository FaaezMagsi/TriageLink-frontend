import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import type { RouteMeta } from '@/app/routes'
import { Icon, Tooltip } from '@/components/ui'
import { spring } from '@/design/motion'
import { cn } from '@/lib/cn'

interface Props {
  item: RouteMeta
  active: boolean
  /** Icon rail: the label fades out and a tooltip takes its place. */
  collapsed: boolean
  /** Critical alerts waiting on this screen. 0 shows nothing. */
  count: number
  /** Shared by the rows of one sidebar, so the selection glides between them. */
  highlightId: string
  /** The selection only animates when this changes, never because rows moved around it. */
  pathname: string
  onNavigate?: () => void
}

/** One row of the sidebar. The icon sits at the same distance from the edge in both widths, so nothing jumps on collapse. */
export function SidebarItem({ item: { path, title, Icon: Glyph }, active, collapsed, count, highlightId, pathname, onNavigate }: Props) {
  return (
    <li>
      <Tooltip label={count > 0 ? `${title} · ${count} critical` : title} side="right" disabled={!collapsed} className="flex w-full">
        <Link
          to={path}
          onClick={onNavigate}
          aria-current={active ? 'page' : undefined}
          aria-label={count > 0 ? `${title}, ${count} critical` : collapsed ? title : undefined}
          className={cn(
            'group/item relative flex h-nav-row w-full items-center gap-3.5 rounded-md pl-[0.8125rem] pr-2.5 text-callout transition-[color,background-color,transform] duration-150 focus-visible:-outline-offset-2 active:scale-[0.98]',
            active ? 'font-semibold text-accent-ink' : 'font-medium text-ink hover:bg-side-hover active:bg-side-select',
          )}
        >
          {active && <motion.span layoutId={highlightId} layoutDependency={pathname} transition={spring} style={{ borderTopLeftRadius: 11, borderBottomLeftRadius: 11, borderTopRightRadius: 18, borderBottomRightRadius: 18 }} className="side-selection absolute inset-0" aria-hidden="true" />}
          <Icon as={Glyph} filled={active} className={cn('relative size-5 shrink-0 transition-colors', active ? 'text-accent-ink' : 'text-side-icon group-hover/item:text-ink')} />
          <span className={cn('relative min-w-0 flex-1 truncate transition-opacity transition-ios', collapsed && 'opacity-0')}>{title}</span>
          {count > 0 && <AlertCount key={count} count={count} corner={collapsed} />}
        </Link>
      </Tooltip>
    </li>
  )
}

/** A small, quiet count. In the icon rail it moves to the icon's corner and turns solid, so it stays readable at that size. */
export function AlertCount({ count, corner }: { count: number; corner?: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'animate-pop num grid shrink-0 place-items-center rounded-full font-semibold',
        corner ? 'absolute right-0.5 top-0 h-4 min-w-4 bg-crit-solid px-1 text-[0.6875rem] leading-none text-on-crit-solid' : 'side-badge relative h-[1.375rem] min-w-[1.375rem] px-1.5 text-caption leading-none text-side-badge-ink',
      )}
    >
      {count}
    </span>
  )
}
