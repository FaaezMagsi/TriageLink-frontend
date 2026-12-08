import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { motion } from 'framer-motion'
import { getCrumbs } from '@/app/routes'
import { pageVariants } from '@/design/motion'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import { signalRouteDrawn } from '@/app/route-signal'
import { PatientSheetProvider } from '@/features/patients/quick-view/PatientSheetProvider'
import { MobileDrawer } from './MobileDrawer'
import { Sidebar } from './Sidebar'
import { TabBar } from './TabBar'
import { Topbar } from './Topbar'

const KEY = 'triagelink-sidebar-collapsed'
/** A saved choice wins. Otherwise the sidebar starts full from 1280 px, and as an icon rail below that. */
const readCollapsed = () => {
  try {
    const saved = localStorage.getItem(KEY)
    if (saved !== null) return saved === '1'
  } catch { /* fall through to the width rule */ }
  return window.innerWidth < 1280
}

/** Navigation adapts by width, it does not just shrink:
 *  phone (< 768)      tab bar + More drawer, one-line topbar
 *  tablet (768-1023)  icon rail, the menu button opens the full navigation as a drawer
 *  laptop and up      full sidebar or icon rail, chosen by the person and remembered */
export function AppShell() {
  const isLg = useMediaQuery('(min-width: 1024px)')
  const [collapsed, setCollapsed] = useState(readCollapsed)
  const [drawer, setDrawer] = useState(false)
  const [announcement, setAnnouncement] = useState('')
  const main = useRef<HTMLElement>(null)
  const { pathname } = useLocation()
  const lastPath = useRef(pathname)
  const closeDrawer = useCallback(() => setDrawer(false), [])

  const toggle = () => setCollapsed((c) => {
    try { localStorage.setItem(KEY, c ? '0' : '1') } catch { /* choice lasts for this visit only */ }
    return !c
  })

  // The drawer is only for narrower screens: close it if the window grows past that.
  if (isLg && drawer) setDrawer(false)

  // Page title in the browser tab. Keyboard users start at the top of the new page, and screen readers hear where they landed.
  useEffect(() => {
    const { title } = getCrumbs(pathname)
    document.title = `${title} · TriageLink`
    // Only a real route change moves focus. Comparing paths (not a first-render flag) also survives React StrictMode's
    // double effect, so on first load focus stays at the top and the skip link is the first Tab stop.
    if (lastPath.current !== pathname) { lastPath.current = pathname; main.current?.focus({ preventScroll: true }); setAnnouncement(title) }
  }, [pathname])
  // The new screen is on the page: scroll to its top, then tell the page transition it can take its "after" picture.
  useLayoutEffect(() => { window.scrollTo(0, 0); signalRouteDrawn() }, [pathname])
  // Keep the scrollbar track on every screen, so the page never changes width between a long screen and a short one.
  useLayoutEffect(() => {
    document.documentElement.classList.add('app-scroll')
    return () => document.documentElement.classList.remove('app-scroll')
  }, [])

  return (
    <div className="flex min-h-dvh">
      <a href="#main" className="sr-only z-[60] rounded-full bg-primary px-5 py-3 font-semibold text-primary-ink focus:not-sr-only focus:fixed focus:left-4 focus:top-4">Skip to content</a>
      <Sidebar collapsed={!isLg || collapsed} />
      <MobileDrawer open={drawer} onClose={closeDrawer} />
      <div className="relative flex min-w-0 flex-1 flex-col">
        <Topbar collapsed={collapsed} isLg={isLg} onToggleCollapse={toggle} onOpenDrawer={() => setDrawer(true)} />
        <main id="main" ref={main} tabIndex={-1} className="min-w-0 flex-1 pb-tabbar outline-none">
          {/* A link click already cross-fades the whole page (ViewTransitionLinks), so the page's own fade is skipped then. */}
          <motion.div key={pathname} variants={pageVariants} initial={document.documentElement.dataset.vt ? false : 'initial'} animate="animate">
            <PatientSheetProvider><Outlet /></PatientSheetProvider>
          </motion.div>
        </main>
      </div>
      <TabBar onMore={() => setDrawer(true)} />
      <p className="sr-only" role="status" aria-live="polite">{announcement}</p>
    </div>
  )
}
