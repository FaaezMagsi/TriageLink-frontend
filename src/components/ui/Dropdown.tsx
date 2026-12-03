import { useCallback, useContext, useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { cn } from '@/lib/cn'
import { easeIOS } from '@/design/motion'
import { CloseContext } from './dropdown-context'

interface TriggerApi {
  open: boolean
  props: { id: string; onClick: () => void; 'aria-haspopup': 'menu' | 'dialog'; 'aria-expanded': boolean; 'aria-controls': string }
}

interface DropdownProps {
  trigger: (api: TriggerApi) => ReactNode
  children: ReactNode
  /** menu: list of actions with arrow-key navigation, Tab closes it. panel: free content such as notifications, Tab moves through it. */
  kind?: 'menu' | 'panel'
  align?: 'start' | 'end'
  /** Accessible name of a panel. */
  label?: string
  className?: string
}

const ITEMS = '[role="menuitem"]:not([disabled])'

/** Click-to-open popover, one at a time.
 *  Dismissed by Esc, an outside click, choosing an item, or (for panels) moving focus away.
 *  Opening a neighbour with one click swaps the two. Focus returns to the trigger on Esc and on selection. */
export function Dropdown({ trigger, children, kind = 'menu', align = 'end', label, className }: DropdownProps) {
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const id = useId()
  const panelId = `${id}-panel`

  const close = useCallback((returnFocus = true) => {
    setOpen(false)
    if (returnFocus) root.current?.querySelector<HTMLElement>(`[id="${id}"]`)?.focus()
  }, [id])

  useEffect(() => {
    if (!open) return
    const onDown = (e: PointerEvent) => { if (!root.current?.contains(e.target as Node)) close(false) }
    document.addEventListener('pointerdown', onDown)
    // Menus start on their first item. Panels take focus themselves so screen readers announce them.
    if (kind === 'menu') panel.current?.querySelector<HTMLElement>(ITEMS)?.focus()
    else panel.current?.focus()
    return () => document.removeEventListener('pointerdown', onDown)
  }, [open, kind, close])

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') { e.stopPropagation(); close() ; return }
    if (kind !== 'menu') return
    if (e.key === 'Tab') { close(false); return }
    const items = [...(panel.current?.querySelectorAll<HTMLElement>(ITEMS) ?? [])]
    const i = items.indexOf(document.activeElement as HTMLElement)
    const go = (n: number) => { e.preventDefault(); items[(n + items.length) % items.length]?.focus() }
    if (e.key === 'ArrowDown') go(i + 1)
    else if (e.key === 'ArrowUp') go(i - 1)
    else if (e.key === 'Home') go(0)
    else if (e.key === 'End') go(items.length - 1)
  }

  // Panels hold several tab stops, so they close when focus leaves the whole control instead of on Tab.
  const onBlur = (e: React.FocusEvent) => {
    if (kind === 'panel' && open && !root.current?.contains(e.relatedTarget as Node | null)) close(false)
  }

  return (
    <div ref={root} className="relative" onKeyDown={onKeyDown} onBlur={onBlur}>
      {trigger({ open, props: { id, onClick: () => setOpen((o) => !o), 'aria-haspopup': kind === 'menu' ? 'menu' : 'dialog', 'aria-expanded': open, 'aria-controls': panelId } })}
      <AnimatePresence>
        {open && (
          <motion.div
            ref={panel}
            id={panelId}
            role={kind === 'menu' ? 'menu' : 'dialog'}
            aria-label={kind === 'panel' ? (label ?? 'Panel') : undefined}
            aria-labelledby={kind === 'menu' ? id : undefined}
            tabIndex={kind === 'panel' ? -1 : undefined}
            initial={{ opacity: 0, scale: 0.96, y: -6 }}
            animate={{ opacity: 1, scale: 1, y: 0, transition: { duration: 0.18, ease: easeIOS } }}
            exit={{ opacity: 0, scale: 0.97, transition: { duration: 0.1 } }}
            style={{ transformOrigin: align === 'end' ? 'top right' : 'top left' }}
            className={cn('absolute top-full z-50 mt-2 min-w-60 overflow-hidden rounded-lg bg-raised p-1.5 shadow-lg focus:outline-none', align === 'end' ? 'right-0' : 'left-0', className)}
          >
            <CloseContext.Provider value={() => close()}>{children}</CloseContext.Provider>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

interface ItemProps {
  children: ReactNode
  icon?: ReactNode
  to?: string
  onSelect?: () => void
  danger?: boolean
}

export function DropdownItem({ children, icon, to, onSelect, danger }: ItemProps) {
  const close = useContext(CloseContext)
  const cls = cn('flex min-h-10 w-full items-center gap-3 rounded-md px-3 py-2 text-left text-callout font-medium transition-[color,background-color,transform] active:scale-[0.985] focus-visible:outline-offset-[-2px] pointer-coarse:min-h-11', danger ? 'text-crit hover:bg-crit-tint focus:bg-crit-tint active:bg-crit-tint-active' : 'text-ink hover:bg-sunken focus:bg-sunken active:bg-line')
  const body = <>{icon && <span aria-hidden="true" className="grid place-items-center text-muted [&>svg]:size-[18px]">{icon}</span>}{children}</>
  if (to) return <Link role="menuitem" to={to} onClick={() => close()} className={cls}>{body}</Link>
  return <button type="button" role="menuitem" onClick={() => { onSelect?.(); close() }} className={cls}>{body}</button>
}

export const DropdownSeparator = () => <div role="separator" className="my-1.5 h-px bg-line" />
