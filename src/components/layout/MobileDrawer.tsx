import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { X } from 'lucide-react'
import { IconButton } from '@/components/ui'
import { backdropVariants, project, spring } from '@/design/motion'
import { useDialogBehavior } from '@/hooks/useDialogBehavior'
import { SidebarContent } from './SidebarContent'

/** Full navigation as a side sheet. Opened by the phone's More tab and by the menu button on tablets.
 *  Closes on Esc, on a tap outside and after choosing a page. */
export function MobileDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const panel = useRef<HTMLDivElement>(null)
  const { pathname } = useLocation()
  useDialogBehavior(open, onClose, panel)
  useEffect(() => { onClose() }, [pathname, onClose])

  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <motion.div variants={backdropVariants} initial="initial" animate="animate" exit="exit" className="scrim absolute inset-0" onClick={onClose} aria-hidden="true" />
          <motion.div
            ref={panel}
            role="dialog"
            aria-modal="true"
            aria-label="Navigation"
            initial={{ x: '-100%' }}
            animate={{ x: 0, transition: spring }}
            exit={{ x: '-100%', transition: spring }}
            // Swipe left to close: tracks the finger 1:1, resists rightwards, and a flick carries it away.
            drag="x"
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={{ left: 1, right: 0.08 }}
            onDragEnd={(_, info) => {
              const width = panel.current?.offsetWidth ?? 300
              if (info.offset.x + project(info.velocity.x) < -width * 0.4) onClose()
            }}
            className="absolute inset-y-0 left-0 flex w-[19rem] max-w-[86vw] flex-col bg-surface px-3 pb-[max(1rem,env(safe-area-inset-bottom))] pt-4 shadow-lg"
          >
            <div className="absolute right-3 top-3"><IconButton label="Close navigation" icon={<X />} variant="plain" size="sm" onClick={onClose} /></div>
            <SidebarContent collapsed={false} idPrefix="drawer" onNavigate={onClose} />
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  )
}
