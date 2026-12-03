import { Children, isValidElement, useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type ComponentProps, type KeyboardEvent, type ReactElement, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Check, ChevronDown } from 'lucide-react'
import { cn } from '@/lib/cn'
import { spring } from '@/design/motion'
import { CONTROL } from './control'

interface Item { value: string; label: string; disabled: boolean }

const text = (n: ReactNode): string => (typeof n === 'string' || typeof n === 'number' ? String(n) : Array.isArray(n) ? n.map(text).join('') : '')

/** Reads the <option> children, so every existing <Select> keeps working unchanged. */
function readItems(children: ReactNode): Item[] {
  return Children.toArray(children).flatMap((c) => {
    if (!isValidElement(c)) return []
    const el = c as ReactElement<{ value?: string | number; disabled?: boolean; children?: ReactNode }>
    const label = text(el.props.children)
    return [{ value: String(el.props.value ?? label), label, disabled: Boolean(el.props.disabled) }]
  })
}

/** A premium listbox in place of the browser's own menu, which cannot be styled.
 *  A real <select> stays in the page (hidden), so forms, react-hook-form and labels work exactly as before.
 *  Keyboard: Arrow keys, Home, End, Enter or Space to choose, Esc to close, type to jump. */
export function Select({ className, children, value, defaultValue, disabled, id, onChange, ref, ...rest }: ComponentProps<'select'>) {
  const items = readItems(children)
  const listId = useId()
  const native = useRef<HTMLSelectElement | null>(null)
  const root = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const pop = useRef<HTMLDivElement>(null)
  const typed = useRef({ text: '', at: 0 })

  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const [current, setCurrent] = useState(String(value ?? defaultValue ?? ''))
  const [place, setPlace] = useState({ up: false, end: false })

  const setRef = useCallback((node: HTMLSelectElement | null) => {
    native.current = node
    if (typeof ref === 'function') ref(node)
    else if (ref) (ref as { current: HTMLSelectElement | null }).current = node
  }, [ref])

  // A parent that controls the value wins. Otherwise follow the real select, which a form library may have filled in.
  useLayoutEffect(() => {
    if (value == null && native.current) setCurrent(native.current.value)
  }, [value])
  const shown = value != null ? String(value) : current

  const selected = items.find((i) => i.value === shown)
  const placeholder = !selected || (selected.value === '' && selected.disabled) || (selected.value === '' && items.length > 1 && shown === '')
  const shownLabel = selected?.label ?? ''

  const close = useCallback((returnFocus = true) => {
    setOpen(false)
    if (returnFocus) trigger.current?.focus()
  }, [])

  const openList = () => {
    if (disabled) return
    setActive(Math.max(0, items.findIndex((i) => i.value === shown && !i.disabled)))
    setOpen(true)
  }

  const choose = (item: Item) => {
    if (item.disabled) return
    const el = native.current
    if (el) {
      Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value')?.set?.call(el, item.value)
      el.dispatchEvent(new Event('change', { bubbles: true }))
    }
    setCurrent(item.value)
    close()
  }

  // Open below the control, or above when there is no room. Slide to the other edge if it would run off screen.
  useLayoutEffect(() => {
    if (!open || !trigger.current || !pop.current) return
    const t = trigger.current.getBoundingClientRect()
    const p = pop.current.getBoundingClientRect()
    const up = t.bottom + p.height + 12 > window.innerHeight && t.top > p.height + 12
    const end = t.left + p.width > window.innerWidth - 8
    setPlace((s) => (s.up === up && s.end === end ? s : { up, end }))
  }, [open])

  useEffect(() => {
    if (!open) return
    const onDown = (e: PointerEvent) => { if (!root.current?.contains(e.target as Node)) close(false) }
    document.addEventListener('pointerdown', onDown)
    return () => document.removeEventListener('pointerdown', onDown)
  }, [open, close])

  useEffect(() => {
    if (open) pop.current?.querySelector<HTMLElement>(`[data-index="${active}"]`)?.scrollIntoView({ block: 'nearest' })
  }, [open, active])

  const step = (from: number, dir: 1 | -1) => {
    for (let n = 1; n <= items.length; n++) {
      const i = (from + dir * n + items.length * 2) % items.length
      if (!items[i]!.disabled) return i
    }
    return from
  }

  const onKeyDown = (e: KeyboardEvent) => {
    if (disabled) return
    if (!open) {
      if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) { e.preventDefault(); openList() }
      return
    }
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close() }
    else if (e.key === 'Tab') close(false)
    else if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => step(a, 1)) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => step(a, -1)) }
    else if (e.key === 'Home') { e.preventDefault(); setActive(step(-1, 1)) }
    else if (e.key === 'End') { e.preventDefault(); setActive(step(items.length, -1)) }
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); const it = items[active]; if (it) choose(it) }
    else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey) {
      // Type to jump: letters typed in quick succession build a prefix.
      const now = e.timeStamp
      typed.current = { text: (now - typed.current.at > 700 ? '' : typed.current.text) + e.key.toLowerCase(), at: now }
      const i = items.findIndex((it) => !it.disabled && it.label.toLowerCase().startsWith(typed.current.text))
      if (i >= 0) setActive(i)
    }
  }

  return (
    <div ref={root} className="relative" onKeyDown={onKeyDown}>
      {/* The real control: invisible, but it is what forms read and what fires onChange. */}
      <select ref={setRef} value={value} defaultValue={defaultValue} disabled={disabled} onChange={onChange} tabIndex={-1} aria-hidden="true" className="pointer-events-none absolute inset-0 size-full opacity-0" {...rest}>
        {children}
      </select>

      <button
        ref={trigger}
        id={id}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-activedescendant={open ? `${listId}-${active}` : undefined}
        aria-label={rest['aria-label']}
        aria-describedby={rest['aria-describedby']}
        aria-invalid={rest['aria-invalid']}
        disabled={disabled}
        onClick={() => (open ? close() : openList())}
        className={cn(CONTROL, 'flex cursor-pointer items-center text-left pr-12', className)}
      >
        <span className={cn('truncate', placeholder && 'text-muted')}>{shownLabel}</span>
      </button>
      <ChevronDown className={cn('pointer-events-none absolute right-4 top-1/2 size-5 -translate-y-1/2 text-muted transition-transform duration-200', open && 'rotate-180')} aria-hidden="true" />

      <AnimatePresence>
        {open && (
          <motion.div
            ref={pop}
            id={listId}
            role="listbox"
            aria-label={rest['aria-label']}
            initial={{ opacity: 0, scale: 0.97, y: place.up ? 4 : -4 }}
            animate={{ opacity: 1, scale: 1, y: 0, transition: spring }}
            exit={{ opacity: 0, scale: 0.98, transition: { duration: 0.12 } }}
            style={{ transformOrigin: `${place.end ? 'right' : 'left'} ${place.up ? 'bottom' : 'top'}` }}
            className={cn(
              'absolute z-50 max-h-72 w-max min-w-full max-w-[min(24rem,90vw)] scroll-shadow-y [--scroll-bg:var(--raised)] overflow-y-auto rounded-xl p-1.5 shadow-[var(--float-shadow)] [scrollbar-color:var(--line-strong)_transparent] [scrollbar-width:thin]',
              place.up ? 'bottom-full mb-2' : 'top-full mt-2',
              place.end ? 'right-0' : 'left-0',
            )}
          >
            {items.map((it, i) => {
              const isSel = it.value === shown
              return (
                <div
                  key={`${it.value}-${i}`}
                  id={`${listId}-${i}`}
                  data-index={i}
                  role="option"
                  aria-selected={isSel}
                  aria-disabled={it.disabled || undefined}
                  onPointerEnter={() => !it.disabled && setActive(i)}
                  onPointerDown={(e) => e.preventDefault()}
                  onClick={() => choose(it)}
                  className={cn(
                    'flex min-h-10 cursor-pointer items-center justify-between gap-6 rounded-xl px-3 text-callout transition-[color,background-color,transform] active:scale-[0.985] pointer-coarse:min-h-11',
                    isSel ? 'font-semibold text-ink' : 'font-medium text-ink-2',
                    active === i && !it.disabled && 'bg-accent-tint-hover text-ink',
                    it.disabled && 'cursor-not-allowed text-muted opacity-60',
                  )}
                >
                  <span className="whitespace-nowrap">{it.label}</span>
                  {isSel && it.value !== '' && <Check className="size-4 shrink-0 text-accent-ink" style={{ strokeWidth: 2.4 }} aria-hidden="true" />}
                </div>
              )
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
