import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Bell } from 'lucide-react'
import { notifications, useDemoData } from '@/data/mock'
import { Dropdown, IconButton, useDropdownClose } from '@/components/ui'
import { LivePriority } from '@/features/patients/PatientPriority'
import { usePriorityOf } from '@/features/patients/usePriorityOf'
import { ROUTES } from '@/app/routes'
import { formatRelative } from '@/lib/time'
import { cn } from '@/lib/cn'

function Items({ read, onRead }: { read: Set<string>; onRead: (id: string) => void }) {
  const { snapshot } = useDemoData()
  const close = useDropdownClose()
  const list = notifications(snapshot, usePriorityOf())
  return (
    <ul className="scroll-shadow-y max-h-[min(24rem,60dvh)] overflow-y-auto [--scroll-bg:var(--raised)]">
      {list.length === 0 && <li className="px-3 py-8 text-center text-callout text-muted">Nothing needs attention right now.</li>}
      {list.map((n) => {
        const unread = !read.has(n.id)
        return (
          <li key={n.id}>
            <Link
              to={ROUTES.patientDetails.path.replace(':id', n.patientId)}
              onClick={() => { onRead(n.id); close() }}
              className={cn('block rounded-md px-3 py-3 transition-colors hover:bg-sunken focus-visible:outline-offset-[-2px]', unread && 'bg-accent-tint')}
            >
              <div className="flex items-center justify-between gap-3">
                <span className="flex items-center gap-2">
                  <LivePriority e={n.encounter} inline />
                  {unread && <span className="sr-only">Unread</span>}
                </span>
                <span className="text-footnote text-muted">{formatRelative(snapshot.now, n.at)}</span>
              </div>
              <p className={cn('mt-1.5 text-callout text-ink', unread ? 'font-semibold' : 'font-medium')}>{n.title}</p>
              <p className="text-footnote text-muted">{n.detail}</p>
            </Link>
          </li>
        )
      })}
    </ul>
  )
}

function ViewAll() {
  const close = useDropdownClose()
  return <Link to={ROUTES.alerts.path} onClick={() => close()} className="block rounded-md px-3 py-2.5 text-center text-callout font-semibold text-accent-ink transition-colors hover:bg-sunken focus-visible:outline-offset-[-2px]">View all alerts</Link>
}

/** A popover with a short list. Esc, an outside click, moving focus away or choosing a notification closes it.
 *  On a phone it spans the screen width under the bar instead of hanging off the bell. */
export function NotificationsMenu() {
  const { snapshot } = useDemoData()
  const [read, setRead] = useState<Set<string>>(new Set())
  const list = notifications(snapshot, usePriorityOf())
  const unread = list.filter((n) => !read.has(n.id)).length
  return (
    <Dropdown
      kind="panel"
      label="Notifications"
      className="w-96 max-w-[calc(100vw-1.5rem)] p-0 max-sm:fixed max-sm:left-3 max-sm:right-3 max-sm:top-[4.75rem] max-sm:mt-0 max-sm:w-auto"
      trigger={({ props }) => <IconButton label={unread ? `Notifications, ${unread} unread` : 'Notifications'} badge={unread} variant="plain" size="sm" className="text-ink-2" icon={<Bell />} {...props} />}
    >
      <div className="flex items-center justify-between gap-3 px-4 pb-1 pt-3.5">
        <h2 className="text-headline text-ink">Notifications</h2>
        <button
          type="button"
          disabled={unread === 0}
          onClick={() => setRead(new Set(list.map((n) => n.id)))}
          className="rounded-md px-2 py-1 text-footnote font-semibold text-accent-ink transition-colors hover:bg-sunken disabled:cursor-not-allowed disabled:text-muted disabled:opacity-60 disabled:hover:bg-transparent"
        >
          Mark all as read
        </button>
      </div>
      <p className="px-4 pb-2 text-footnote text-muted">Simulated demo data</p>
      <div className="px-1.5"><Items read={read} onRead={(id) => setRead((r) => new Set(r).add(id))} /></div>
      <div className="mt-1 border-t border-line p-1.5">
        <ViewAll />
      </div>
    </Dropdown>
  )
}
