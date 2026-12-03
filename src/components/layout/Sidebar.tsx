import { motion } from 'framer-motion'
import { easeIOS } from '@/design/motion'
import { SidebarContent } from './SidebarContent'

/** Widths in px (framer animates numbers). 17 rem full, 5 rem icon rail.
 *  Topbar.tsx gates the breadcrumb, clock and name on these widths. */
const SIDEBAR_W = { open: 272, collapsed: 80 }

/** Tablet and desktop sidebar. Full with labels, or an icon rail. Phones use the tab bar and drawer instead. */
export function Sidebar({ collapsed }: { collapsed: boolean }) {
  return (
    <motion.aside
      initial={false}
      animate={{ width: collapsed ? SIDEBAR_W.collapsed : SIDEBAR_W.open }}
      transition={{ duration: 0.28, ease: easeIOS }}
      aria-label="Sidebar"
      className="sticky top-0 hidden h-dvh shrink-0 border-r border-line bg-surface px-3 py-4 md:block"
    >
      <SidebarContent collapsed={collapsed} idPrefix="side" />
    </motion.aside>
  )
}
