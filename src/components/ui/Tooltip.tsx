import { useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { cn } from '@/lib/cn'

type Side = 'right' | 'top' | 'bottom'

const GAP = 10
const ANCHOR: Record<Side, (r: DOMRect) => { x: number; y: number }> = {
  right: (r) => ({ x: r.right + GAP, y: r.top + r.height / 2 }),
  top: (r) => ({ x: r.left + r.width / 2, y: r.top - GAP }),
  bottom: (r) => ({ x: r.left + r.width / 2, y: r.bottom + GAP }),
}
const SHIFT: Record<Side, string> = { right: 'translateY(-50%)', top: 'translate(-50%, -100%)', bottom: 'translateX(-50%)' }

/** A short text label for a control that has no visible text.
 *  The trigger must already have its own accessible name (aria-label): the bubble repeats it for sighted users.
 *  Shows on hover and keyboard focus; Esc hides it without moving focus.
 *  The bubble is position: fixed, so scrolling or overflow-hidden parents (like the sidebar) never clip it. */
export function Tooltip({ label, side = 'top', disabled, className, children }: { label: string; side?: Side; disabled?: boolean; className?: string; children: ReactNode }) {
  const root = useRef<HTMLSpanElement>(null)
  const [at, setAt] = useState<{ x: number; y: number } | null>(null)
  const show = () => { const r = root.current?.getBoundingClientRect(); if (r) setAt(ANCHOR[side](r)) }
  const hide = () => setAt(null)
  const style: CSSProperties | undefined = at ? { left: at.x, top: at.y, transform: SHIFT[side] } : undefined

  return (
    <span
      ref={root}
      className={cn('relative inline-flex', className)}
      onPointerEnter={show}
      onPointerLeave={hide}
      onFocus={show}
      onBlur={hide}
      onKeyDown={(e) => { if (e.key === 'Escape') hide() }}
    >
      {children}
      {!disabled && at && (
        <span aria-hidden="true" style={style} className="animate-tip pointer-events-none fixed z-50 whitespace-nowrap rounded-md bg-ink px-3 py-1.5 text-footnote font-semibold text-bg shadow-md">
          {label}
        </span>
      )}
    </span>
  )
}
