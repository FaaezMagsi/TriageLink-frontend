import { useRef, useState, type ReactNode } from 'react'
import { animate, motion, useMotionValue, useMotionValueEvent } from 'framer-motion'
import type { LucideIcon } from 'lucide-react'
import { project, spring } from '@/design/motion'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import { haptic } from '@/lib/haptics'
import { cn } from '@/lib/cn'

export interface SwipeAction { label: string; Icon: LucideIcon; onSelect: () => void; className: string }

const W = 92

/** iOS swipe actions for a list row on phones: drag the row left to uncover shortcuts, drag back to close.
 *  The shortcuts only repeat buttons that are already in the row, so keyboard and screen reader users miss nothing. */
export function SwipeActions({ actions, children }: { actions: SwipeAction[]; children: ReactNode }) {
  const phone = useMediaQuery('(max-width: 767px)')
  const x = useMotionValue(0)
  const [shown, setShown] = useState(false)
  const dragged = useRef(false)
  useMotionValueEvent(x, 'change', (v) => setShown(v < -1))
  const width = actions.length * W
  const settle = (open: boolean, velocity = 0) => { animate(x, open ? -width : 0, { ...spring, velocity }) }

  if (!phone || actions.length === 0) return <div className="relative">{children}</div>
  return (
    <div className="relative overflow-hidden">
      <div aria-hidden="true" className={cn('absolute inset-y-0 right-0 flex', !shown && 'invisible')} style={{ width }}>
        {actions.map(({ label, Icon, onSelect, className }) => (
          <button key={label} type="button" tabIndex={-1} onClick={() => { haptic('tick'); settle(false); onSelect() }} className={cn('flex flex-col items-center justify-center gap-1.5 text-footnote font-semibold', className)} style={{ width: W }}>
            <Icon className="size-5" />{label}
          </button>
        ))}
      </div>
      <motion.div
        style={{ x }}
        drag="x"
        dragDirectionLock
        dragMomentum={false}
        dragConstraints={{ left: -width, right: 0 }}
        dragElastic={{ left: 0.15, right: 0.04 }}
        onDragStart={() => { dragged.current = true }}
        onDragEnd={(_, info) => {
          // Where the flick is heading decides, not only where the finger lifted.
          settle(x.get() + project(info.velocity.x) < -width / 2, info.velocity.x)
          window.setTimeout(() => { dragged.current = false }, 50)
        }}
        onClickCapture={(e) => { if (dragged.current) { e.preventDefault(); e.stopPropagation() } }}
        className="relative touch-pan-y bg-surface"
      >
        {children}
      </motion.div>
    </div>
  )
}
