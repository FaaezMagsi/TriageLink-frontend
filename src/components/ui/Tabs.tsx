import { useRef, type KeyboardEvent, type ReactNode } from 'react'
import { motion } from 'framer-motion'
import { cn } from '@/lib/cn'
import { spring } from '@/design/motion'

export interface TabItem<T extends string> { id: T; label: string; hint?: string }

/** Capsule tab bar. Arrow keys, Home and End move between tabs; on a phone it scrolls sideways. */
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
    <div className="-mx-4 overflow-x-auto px-4 py-1 sm:mx-0 sm:px-px" role="presentation">
      <div role="tablist" aria-label={label} className="material-track inline-flex min-w-max gap-1 rounded-full p-1">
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
              className={cn('relative h-10 whitespace-nowrap rounded-full px-4 text-callout font-semibold transition-[color,background-color,transform] active:scale-[0.96] focus-visible:outline-offset-[-2px] pointer-coarse:h-11', on ? 'text-ink' : 'text-muted hover:bg-lav-tint hover:text-ink')}
            >
              {on && <motion.span layoutId={`${idBase}-pill`} transition={spring} className="material-pill absolute inset-0 rounded-full border-[1.5px] border-faint" aria-hidden="true" />}
              <span className="relative">{t.label}</span>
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
