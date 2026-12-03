import { useRef, type KeyboardEvent, type ReactNode } from 'react'
import { motion } from 'framer-motion'
import { cn } from '@/lib/cn'
import { spring } from '@/design/motion'

export interface TabItem<T extends string> { id: T; label: string; hint?: string }

/** Underlined tab bar. Arrow keys, Home and End move between tabs; on a phone it scrolls sideways. */
export function Tabs<T extends string>({ tabs, value, onChange, label, idBase }: { tabs: TabItem<T>[]; value: T; onChange: (v: T) => void; label: string; idBase: string }) {
  const refs = useRef<Record<string, HTMLButtonElement | null>>({})
  const move = (e: KeyboardEvent, i: number) => {
    const last = tabs.length - 1
    const next = e.key === 'ArrowRight' ? (i === last ? 0 : i + 1) : e.key === 'ArrowLeft' ? (i === 0 ? last : i - 1) : e.key === 'Home' ? 0 : e.key === 'End' ? last : -1
    if (next < 0) return
    e.preventDefault()
    const t = tabs[next]!
    onChange(t.id)
    refs.current[t.id]?.focus()
  }
  return (
    <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0" role="presentation">
      <div role="tablist" aria-label={label} className="flex min-w-max gap-1 border-b border-line">
        {tabs.map((t, i) => {
          const on = t.id === value
          return (
            <button
              key={t.id}
              ref={(el) => { refs.current[t.id] = el }}
              role="tab"
              type="button"
              id={`${idBase}-tab-${t.id}`}
              aria-selected={on}
              aria-controls={`${idBase}-panel-${t.id}`}
              tabIndex={on ? 0 : -1}
              onClick={() => onChange(t.id)}
              onKeyDown={(e) => move(e, i)}
              className={cn('relative h-12 whitespace-nowrap rounded-t-md px-4 text-callout font-semibold transition-[color,transform] active:scale-[0.96] focus-visible:outline-offset-[-2px]', on ? 'text-ink' : 'text-muted hover:text-ink')}
            >
              {t.label}
              {on && <motion.span layoutId={`${idBase}-underline`} transition={spring} className="absolute inset-x-3 -bottom-px h-0.5 rounded-full bg-accent" aria-hidden="true" />}
            </button>
          )
        })}
      </div>
    </div>
  )
}

export function TabPanel({ idBase, id, active, children }: { idBase: string; id: string; active: boolean; children: ReactNode }) {
  if (!active) return null
  return <div role="tabpanel" id={`${idBase}-panel-${id}`} aria-labelledby={`${idBase}-tab-${id}`} tabIndex={0} className="animate-panel focus-visible:outline-offset-4">{children}</div>
}
