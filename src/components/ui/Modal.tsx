import { useId, useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion, useDragControls, useMotionValue, useTransform, type PanInfo } from 'framer-motion'
import { X } from 'lucide-react'
import { haptic } from '@/lib/haptics'
import { backdropVariants, bottomSheetVariants, dialogVariants, project, sidePanelVariants } from '@/design/motion'
import { cn } from '@/lib/cn'
import { useDialogBehavior } from '@/hooks/useDialogBehavior'
import { useMediaQuery } from '@/hooks/useMediaQuery'

interface ModalProps {
  open: boolean
  onClose: () => void
  title: string
  description?: string
  children?: ReactNode
  footer?: ReactNode
  /** side: from 640 px up it is an inspector panel on the right. On phones every dialog is a bottom sheet. */
  placement?: 'center' | 'side'
}

/** Accessible dialog: Esc closes, Tab stays inside, focus returns to the opener, page does not scroll behind it. */
export function Modal({ open, onClose, title, description, children, footer, placement = 'center' }: ModalProps) {
  const titleId = useId()
  const panel = useRef<HTMLDivElement>(null)
  const controls = useDragControls()
  // Below 640 px the dialog is a bottom sheet: it follows the finger, and a flick throws it away.
  const isSheet = !useMediaQuery('(min-width: 640px)')

  const y = useMotionValue<number | string>(0)
  // 1 at rest, fading to 0 as the sheet leaves. y is a string while the entry animation is still at its start.
  const scrimOpacity = useTransform(y, (v) => (typeof v === 'number' ? Math.max(0, 1 - v / (panel.current?.offsetHeight ?? 400)) : 1))

  const side = placement === 'side' && !isSheet
  // A side panel leaves the page where it is, so people keep their place in the list beside it.
  useDialogBehavior(open, onClose, panel, !side)

  const onDragEnd = (_: PointerEvent, info: PanInfo) => {
    const height = panel.current?.offsetHeight ?? 400
    // Decide from where the gesture is heading, not only where the finger let go.
    if (info.offset.y + project(info.velocity.y) > height * 0.4) { haptic('tick'); onClose() }
  }

  // Rendered on the body, outside the page, so the page can step back behind it without moving the dialog.
  return createPortal(
    <AnimatePresence>
      {open && (
        <div className={cn('fixed inset-0 z-50 flex items-end justify-center p-4', side ? 'sm:items-stretch sm:justify-end sm:p-3' : 'sm:items-center')}>
          {/* The outer layer fades in and out; the inner one dims in step with the sheet as it is dragged away. */}
          <motion.div variants={backdropVariants} initial="initial" animate="animate" exit="exit" className="absolute inset-0" onClick={onClose} aria-hidden="true">
            <motion.div style={{ opacity: scrimOpacity }} className="scrim absolute inset-0" />
          </motion.div>
          <motion.div
            ref={panel}
            style={{ y }}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            variants={isSheet ? bottomSheetVariants : side ? sidePanelVariants : dialogVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            drag={isSheet ? 'y' : false}
            dragControls={controls}
            dragListener={false}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0.08, bottom: 0.9 }}
            onDragEnd={onDragEnd}
            className={cn('relative flex w-full flex-col rounded-2xl bg-raised p-6 shadow-lg sm:p-7', side ? 'h-full max-w-md' : 'max-h-[88vh] max-w-lg')}
          >
            {isSheet && (
              // Grab handle: only this strip starts a drag, so scrolling and typing inside the sheet are untouched.
              <div onPointerDown={(e) => controls.start(e)} className="absolute inset-x-0 top-0 flex h-9 touch-none cursor-grab justify-center pt-2 active:cursor-grabbing" aria-hidden="true">
                <span className="h-1 w-9 rounded-full bg-control/60" />
              </div>
            )}
            <button type="button" onClick={onClose} aria-label="Close" className="absolute right-4 top-4 grid size-9 place-items-center rounded-full bg-sunken text-ink-2 transition-colors hover:bg-line hover:text-ink active:bg-line-strong pointer-coarse:size-11 sm:right-5 sm:top-5">
              <X className="size-4" aria-hidden="true" />
            </button>
            <h2 id={titleId} className="pr-10 text-title2 text-ink">{title}</h2>
            {description && <p className="mt-1.5 text-callout text-muted">{description}</p>}
            {children && <div className={cn('mt-5 overflow-y-auto', side && 'flex-1')}>{children}</div>}
            {footer && <div className="mt-7 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">{footer}</div>}
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  )
}
