import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { Activity, Menu, PanelLeftClose, PanelLeftOpen, Search } from 'lucide-react'
import { IconButton, Tooltip } from '@/components/ui'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import { useDemoData } from '@/data/mock'
import { Breadcrumbs } from './Breadcrumbs'
import { GlobalSearch } from './GlobalSearch'
import { NotificationsMenu } from './NotificationsMenu'
import { ThemeSwitch } from './ThemeSwitch'
import { UserMenu } from './UserMenu'

const dateFmt = new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })
const timeFmt = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit' })

interface Props {
  /** Sidebar is an icon rail (only meaningful from 1024 px up). */
  collapsed: boolean
  /** From 1024 px the button collapses the sidebar. Below it, the button opens the navigation drawer. */
  isLg: boolean
  onToggleCollapse: () => void
  onOpenDrawer: () => void
}

/** One 56 px row, in three groups: where you are, search, and status and account.
 *  Phones show the brand, a search button, notifications, theme and account; location comes from the tab bar. */
export function Topbar({ collapsed, isLg, onToggleCollapse, onOpenDrawer }: Props) {
  const { snapshot, ahead } = useDemoData()
  const now = snapshot.now
  const aheadMin = Math.round(ahead / 60_000)
  const [searchOpen, setSearchOpen] = useState(false)
  // Scroll edge: nothing at rest. Once content moves under the bar, it softly blurs and fades away there.
  const [scrolled, setScrolled] = useState(false)
  // Large title: once the page's big heading slides under the bar, the bar shows it in small type.
  const [title, setTitle] = useState('')
  const { pathname } = useLocation()
  useEffect(() => {
    const on = () => {
      setScrolled(window.scrollY > 4)
      const h = document.querySelector('main [data-large-title]')
      setTitle(h && h.getBoundingClientRect().bottom < 68 ? (h.textContent ?? '') : '')
    }
    on()
    window.addEventListener('scroll', on, { passive: true })
    return () => window.removeEventListener('scroll', on)
  }, [pathname])
  const smallTitle = title ? <span aria-hidden="true" className="animate-panel block min-w-0 truncate text-headline text-ink">{title}</span> : null
  // The bar's room depends on the sidebar: 80 px rail or 264 px full. Show the extras only when they fit on one line.
  const crumbsRail = useMediaQuery('(min-width: 1200px)')
  const crumbsFull = useMediaQuery('(min-width: 1400px)')
  const extrasRail = useMediaQuery('(min-width: 1360px)')
  const extrasFull = useMediaQuery('(min-width: 1552px)')
  const showCrumbs = isLg && (collapsed ? crumbsRail : crumbsFull)
  const roomy = isLg && (collapsed ? extrasRail : extrasFull)
  const navLabel = isLg ? (collapsed ? 'Expand sidebar' : 'Collapse sidebar') : 'Open navigation'

  return (
    <header className="pointer-events-none sticky top-0 z-30 px-page-x pt-[max(0.625rem,env(safe-area-inset-top))] md:pt-3">
      <div aria-hidden="true" data-on={scrolled || undefined} className="scroll-edge" />
      <div data-scrolled={scrolled || undefined} className="island animate-island pointer-events-auto mx-auto max-w-[90rem]">
      <div className="relative flex h-[56px] items-center gap-2 px-2.5 md:grid md:grid-cols-[minmax(0,1fr)_minmax(0,28rem)_minmax(0,1fr)] md:gap-4 md:px-3">
        {/* Phone: brand */}
        <div className="flex min-w-0 flex-1 items-center gap-2.5 overflow-hidden md:hidden">
          {!title && <span className="grid size-[36px] shrink-0 place-items-center rounded-xl bg-primary text-primary-ink"><Activity className="size-[18px]" aria-hidden="true" /></span>}
          {smallTitle ?? <span className="hidden truncate text-headline text-ink min-[430px]:inline">TriageLink</span>}
        </div>

        {/* Tablet and desktop, group 1: navigation control and location */}
        <div className="hidden min-w-0 items-center gap-1 md:flex">
          <Tooltip label={navLabel} side="bottom">
            <IconButton
              label={navLabel}
              aria-expanded={isLg ? !collapsed : undefined}
              icon={isLg ? (collapsed ? <PanelLeftOpen /> : <PanelLeftClose />) : <Menu />}
              variant="ghost"
              size="sm"
              className="text-ink-2"
              onClick={isLg ? onToggleCollapse : onOpenDrawer}
            />
          </Tooltip>
          {(showCrumbs || smallTitle) && <><span className="mx-2 h-5 w-px shrink-0 bg-line" aria-hidden="true" /><div className="min-w-0">{smallTitle ?? <Breadcrumbs />}</div></>}
        </div>

        {/* Group 2: patient search, centred */}
        <div className="hidden min-w-0 md:block">
          <div className="mx-auto w-full max-w-[24rem] transition-[max-width] duration-300 ease-[var(--ease-ios)] focus-within:max-w-[28rem]"><GlobalSearch /></div>
        </div>

        {/* Group 3: status and account */}
        <div className="flex shrink-0 items-center gap-2 md:justify-end md:gap-2.5">
          {roomy && (
            <>
              <div className="whitespace-nowrap text-right leading-tight" aria-label="Current date and time">
                <div className="num text-callout font-semibold text-ink">{timeFmt.format(now)}</div>
                <div className="text-footnote text-muted">{dateFmt.format(now)}{aheadMin > 0 && <span className="num font-semibold text-ink-2" title={`The demo clock is ${aheadMin} minutes ahead of real time`}> · +{aheadMin} min</span>}</div>
              </div>
              <span className="h-6 w-px bg-line" aria-hidden="true" />
            </>
          )}
          <div className="cluster flex items-center gap-[2px] rounded-full p-[4px]">
            <IconButton label="Search patients" icon={<Search />} variant="plain" size="sm" className="text-ink-2 md:hidden" aria-expanded={searchOpen} onClick={() => setSearchOpen((o) => !o)} />
            <NotificationsMenu />
            <ThemeSwitch />
          </div>
          <UserMenu showName={roomy} />
        </div>
      </div>

      {/* Phone search: a second row only while searching, so the bar stays one line the rest of the time */}
      {searchOpen && (
        <div className="flex items-center gap-2 border-t border-line px-3 py-2 md:hidden">
          <div className="min-w-0 flex-1"><GlobalSearch autoFocus onDismiss={() => setSearchOpen(false)} /></div>
          <button type="button" onClick={() => setSearchOpen(false)} className="h-11 shrink-0 rounded-md px-2 text-callout font-semibold text-accent-ink transition-colors hover:bg-sunken">Cancel</button>
        </div>
      )}
      </div>
    </header>
  )
}
