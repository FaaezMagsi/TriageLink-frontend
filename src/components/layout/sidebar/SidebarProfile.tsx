import { LogOut } from 'lucide-react'
import { Avatar, IconButton, Tooltip } from '@/components/ui'
import { DEMO_USER } from '@/data/demo'
import { cn } from '@/lib/cn'

/** The signed-in person, anchored under the navigation. Demo only: signing out returns to the sign-in screen. */
export function SidebarProfile({ collapsed, onSignOut }: { collapsed: boolean; onSignOut: () => void }) {
  return (
    <div className="shrink-0">
      <div className="mx-1 mb-2.5 h-px bg-side-divider" />
      <div className={cn('flex items-center px-[0.3125rem]', collapsed ? 'flex-col gap-1.5' : 'gap-2.5')}>
        <Tooltip label={`${DEMO_USER.name} · ${DEMO_USER.role}`} side="right" disabled={!collapsed}>
          <Avatar name={DEMO_USER.name} size="sm" status={DEMO_USER.status} />
        </Tooltip>
        <div className={cn('min-w-0 flex-1 leading-tight', collapsed && 'sr-only')}>
          <div className="truncate text-callout font-semibold text-ink">{DEMO_USER.name}</div>
          <div className="truncate text-caption text-muted">{DEMO_USER.role}</div>
        </div>
        <Tooltip label="Sign out" side={collapsed ? 'right' : 'top'}>
          <IconButton label="Sign out" icon={<LogOut />} variant="plain" size="sm" className="text-muted hover:bg-side-hover hover:text-ink" onClick={onSignOut} />
        </Tooltip>
      </div>
    </div>
  )
}
