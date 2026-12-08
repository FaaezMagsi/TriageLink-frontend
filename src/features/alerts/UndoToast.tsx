import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { CheckCheck } from 'lucide-react'
import { Button } from '@/components/ui'

const STAY = 8000

/** Confirms what just happened and offers to take it back. It waits while the pointer or keyboard is on it. */
export function UndoToast({ message, onUndo, onClose }: { message: string; onUndo: () => void; onClose: () => void }) {
  const [held, setHeld] = useState(false)
  useEffect(() => {
    if (held) return
    const t = window.setTimeout(onClose, STAY)
    return () => window.clearTimeout(t)
  }, [held, onClose, message])
  return createPortal(
    <div className="pointer-events-none fixed inset-x-0 bottom-tabbar z-40 flex justify-center px-4 pb-3">
      <div role="status" onPointerEnter={() => setHeld(true)} onPointerLeave={() => setHeld(false)} onFocus={() => setHeld(true)} onBlur={() => setHeld(false)}
        className="material-float pointer-events-auto flex w-full max-w-md animate-panel items-center gap-3 rounded-2xl py-2 pl-4 pr-2">
        <CheckCheck className="size-5 shrink-0 text-muted" aria-hidden="true" />
        <p className="min-w-0 flex-1 text-callout text-ink">{message}</p>
        <Button variant="ghost" size="sm" onClick={onUndo}>Undo</Button>
      </div>
    </div>,
    document.body,
  )
}
