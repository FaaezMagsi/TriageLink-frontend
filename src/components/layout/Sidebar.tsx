import { motion } from 'framer-motion'
import { easeIOS } from '@/design/motion'
import { SidebarContent } from './SidebarContent'

/** Widths in rem, so the panel grows with the person's text size. They include the 12 px gap to the window's edge:
 *  at the default size a 252 px panel, or a 68 px icon rail. Topbar.tsx gates the breadcrumb, clock and name on these widths. */
const SIDEBAR_W = { open: '16.5rem', collapsed: '5rem' }

/** Tablet and desktop sidebar: a frosted panel floating inside its column. Full with labels, or an icon rail.
 *  Phones use the tab bar and drawer instead. */
export function Sidebar({ collapsed }: { collapsed: boolean }) {
  return (
    <motion.aside
      initial={false}
      animate={{ width: collapsed ? SIDEBAR_W.collapsed : SIDEBAR_W.open }}
      transition={{ duration: 0.32, ease: easeIOS }}
      aria-label="Sidebar"
      className="sticky top-0 hidden h-dvh shrink-0 py-3 pl-3 md:block"
    >
      <div aria-hidden="true" className="side-ambient pointer-events-none absolute inset-y-0 left-0 -right-12 -z-10" />
      <div className="side-panel h-full overflow-hidden rounded-[1.375rem] px-2.5 pb-3 pt-4 [@media(max-height:700px)]:pt-3">
        <SidebarContent collapsed={collapsed} idPrefix="side" />
      </div>
    </motion.aside>
  )
}
