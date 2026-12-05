import { useNavigate } from 'react-router-dom'
import { ChevronDown, LogOut, Settings } from 'lucide-react'
import { DEMO_USER } from '@/data/demo'
import { Avatar, Dropdown, DropdownItem, DropdownSeparator, StatusBadge } from '@/components/ui'
import { ROUTES } from '@/app/routes'
import { cn } from '@/lib/cn'
import { signOut } from '@/lib/session'

/** Account menu: who is signed in, Settings, Sign out. The name shows beside the avatar only when the bar has room. */
export function UserMenu({ showName }: { showName?: boolean }) {
  const navigate = useNavigate()
  return (
    <Dropdown
      trigger={({ props }) => (
        <button type="button" aria-label={`Account menu for ${DEMO_USER.name}`} className={cn('flex h-[40px] items-center gap-2 rounded-full p-0.5 transition-colors hover:bg-sunken active:bg-line pointer-coarse:h-[44px]', showName && 'pr-3')} {...props}>
          <span className="relative grid shrink-0 place-items-center rounded-full bg-[conic-gradient(from_200deg,var(--accent),var(--plum),var(--accent))] p-[2px]"><Avatar name={DEMO_USER.name} size="sm" status={DEMO_USER.status} className="!bg-surface ring-2 ring-[var(--surface)]" /></span>
          {showName && <><span className="whitespace-nowrap text-callout font-semibold text-ink">{DEMO_USER.name}</span><ChevronDown className="size-4 text-muted" aria-hidden="true" /></>}
        </button>
      )}
      className="w-64"
    >
      <div className="px-3 pb-3 pt-2">
        <div className="flex items-center gap-3">
          <Avatar name={DEMO_USER.name} status={DEMO_USER.status} />
          <div className="min-w-0"><div className="truncate text-callout font-semibold text-ink">{DEMO_USER.name}</div><div className="truncate text-footnote text-muted">{DEMO_USER.role}</div></div>
        </div>
        <StatusBadge status="online" className="mt-3" />
      </div>
      <DropdownSeparator />
      <DropdownItem to={ROUTES.settings.path} icon={<Settings />}>Settings</DropdownItem>
      <DropdownSeparator />
      <DropdownItem danger icon={<LogOut />} onSelect={() => { signOut(); navigate(ROUTES.login.path) }}>Sign out</DropdownItem>
    </Dropdown>
  )
}
