import { useEffect, type RefObject } from 'react'
import { Check } from 'lucide-react'

const HOLD = 850
const CLOSE = 340

/** Covers a row that has just been resolved: a tick is drawn, then the row closes up. */
export function ResolvedOverlay({ row, onGone }: { row: RefObject<HTMLLIElement | null>; onGone: () => void }) {
  useEffect(() => {
    const el = row.current
    let closing: Animation | undefined
    const first = window.setTimeout(() => {
      if (!el) return
      el.style.overflow = 'hidden'
      closing = el.animate([{ height: `${el.offsetHeight}px`, opacity: 1 }, { height: '0px', opacity: 0 }], { duration: CLOSE, easing: 'cubic-bezier(0.32, 0.72, 0, 1)', fill: 'forwards' })
    }, HOLD)
    // Timers, not animation events, so a throttled tab can never leave the row stuck.
    const second = window.setTimeout(() => { if (el) el.dataset.gone = '1'; onGone() }, HOLD + CLOSE + 20)
    return () => { window.clearTimeout(first); window.clearTimeout(second); closing?.cancel() }
    // The sequence runs once for this row; a re-render of the page must not restart it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div role="status" className="animate-panel absolute inset-0 z-10 flex items-center justify-center gap-3 bg-surface/95">
      <span className="animate-pop grid size-11 place-items-center rounded-full bg-low-tint text-low"><Check className="tick-draw size-6" aria-hidden="true" /></span>
      <span className="text-headline text-ink">Resolved</span>
    </div>
  )
}
