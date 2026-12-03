import { LogOut } from 'lucide-react'
import { IconButton, Tooltip } from '@/components/ui'
import { DEMO_USER } from '@/data/demo'
import { cn } from '@/lib/cn'

const INITIALS = DEMO_USER.name.replace(/^Dr\.?\s+/, '').split(/\s+/).map((part) => part[0]).join('')

/** The signed-in person, anchored under the navigation. Demo only: signing out returns to the sign-in screen. */
export function SidebarProfile({ collapsed, onSignOut }: { collapsed: boolean; onSignOut: () => void }) {
  return (
    <div className="shrink-0">
      <div className="mx-2 mb-3 h-px bg-side-divider" />
      <div className={cn('flex items-center transition-[padding] transition-ios', collapsed ? 'flex-col gap-1.5 px-[0.3125rem]' : 'gap-2.5 pl-[0.5625rem] pr-1')}>
        <Tooltip label={`${DEMO_USER.name} · ${DEMO_USER.role}`} side="right" disabled={!collapsed}>
          <span className="brand-mark relative grid size-9 shrink-0 place-items-center rounded-full text-footnote font-semibold text-primary-ink">
            <span aria-hidden="true">{INITIALS}</span>
            <span role="img" aria-label="Online, demo session" title="Online, demo session" className="absolute -bottom-0.5 -right-0.5 size-3 rounded-full bg-success-dot ring-2 ring-[var(--side-solid)]" />
          </span>
        </Tooltip>
        <div className={cn('min-w-0 flex-1 leading-tight', collapsed && 'sr-only')}>
          <div className="truncate text-callout font-semibold text-ink">{DEMO_USER.name}</div>
          <div className="truncate text-caption text-side-label">{DEMO_USER.role}</div>
        </div>
        <Tooltip label="Sign out" side={collapsed ? 'right' : 'top'}>
          <IconButton label="Sign out" icon={<LogOut />} variant="plain" size="sm" className="text-side-icon hover:bg-side-hover hover:text-ink" onClick={onSignOut} />
        </Tooltip>
      </div>
    </div>
  )
}
