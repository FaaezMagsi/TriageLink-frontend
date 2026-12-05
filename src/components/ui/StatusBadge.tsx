import type { ReactNode } from 'react'
import { CircleCheck, CircleDashed, Clock3, RefreshCw, WifiOff, type LucideIcon } from 'lucide-react'
import { cn } from '@/lib/cn'

export type Status = 'online' | 'away' | 'offline' | 'syncing' | 'planned'

const STYLE: Record<Status, { label: string; Icon: LucideIcon; dot: string; wrap: string }> = {
  online: { label: 'Demo session', Icon: CircleCheck, dot: 'bg-success-dot', wrap: 'bg-success-tint text-success' },
  away: { label: 'Away', Icon: Clock3, dot: 'bg-warning-dot', wrap: 'bg-warning-tint text-warning' },
  offline: { label: 'Offline', Icon: WifiOff, dot: 'bg-faint', wrap: 'bg-sunken text-ink-2' },
  syncing: { label: 'Syncing', Icon: RefreshCw, dot: 'bg-accent', wrap: 'bg-accent-tint text-accent-ink' },
  planned: { label: 'Planned', Icon: CircleDashed, dot: 'bg-faint', wrap: 'bg-sunken text-ink-2' },
}

/** System or connection state. For clinical priority use SeverityBadge instead. */
export function StatusBadge({ status, children, className }: { status: Status; children?: ReactNode; className?: string }) {
  const s = STYLE[status]
  return (
    <span className={cn('inline-flex items-center gap-2 whitespace-nowrap rounded-full px-3 py-1 text-footnote font-semibold', s.wrap, className)}>
      <s.Icon className="size-3.5" aria-hidden="true" />
      {children ?? s.label}
    </span>
  )
}

/** Compact presence mark for tight spaces such as the avatar: a small round badge with a glyph, never a bare dot. */
export const StatusDot = ({ status, className }: { status: Status; className?: string }) => {
  const { Icon, label, dot } = STYLE[status]
  return (
    <span role="img" aria-label={label} className={cn('grid size-[16px] place-items-center rounded-full text-white ring-2 ring-[var(--surface)]', dot, className)}>
      <Icon className="size-[10px]" style={{ strokeWidth: 2.6 }} aria-hidden="true" />
    </span>
  )
}
