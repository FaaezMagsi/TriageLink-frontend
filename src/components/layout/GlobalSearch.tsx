import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { SearchInput } from '@/components/ui'
import { LivePriority } from '@/features/patients/PatientPriority'
import { usePriorityOf } from '@/features/patients/usePriorityOf'
import { searchEncounters, useDemoData } from '@/data/mock'
import { ROUTES } from '@/app/routes'
import { cn } from '@/lib/cn'

const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.userAgent)

/** Search simulated patients by ID, name, complaint or priority. Arrow keys and Enter work; Ctrl/Cmd+K focuses it. */
export function GlobalSearch({ autoFocus, onDismiss }: { autoFocus?: boolean; onDismiss?: () => void } = {}) {
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const box = useRef<HTMLDivElement>(null)
  const listId = useId()
  const navigate = useNavigate()
  const { snapshot } = useDemoData()

  const priorityOf = usePriorityOf()

  const results = useMemo(() => searchEncounters(snapshot, q, priorityOf), [snapshot, q, priorityOf])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); box.current?.querySelector('input')?.focus() }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [])

  const show = open && q.trim().length > 0
  const go = (id: string) => { navigate(ROUTES.patientDetails.path.replace(':id', encodeURIComponent(id))); setQ(''); setOpen(false) }

  return (
    <div
      ref={box}
      className="relative w-full"
      onBlur={(e) => { if (!box.current?.contains(e.relatedTarget as Node)) setOpen(false) }}
    >
      <SearchInput
        value={q}
        onValueChange={(v) => { setQ(v); setActive(0); setOpen(true) }}
        placeholder="Search patients"
        aria-label="Search patients"
        hint={isMac ? '⌘K' : 'Ctrl K'}
        role="combobox"
        aria-expanded={show}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={show && results[active] ? `${listId}-${active}` : undefined}
        onFocus={() => setOpen(true)}
        autoFocus={autoFocus}
        onKeyDown={(e) => {
          if (e.key === 'Escape') { setOpen(false); onDismiss?.(); return }
          if (!results.length) return
          if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => (a + 1) % results.length) }
          if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => (a - 1 + results.length) % results.length) }
          if (e.key === 'Enter') { e.preventDefault(); const p = results[active]; if (p) go(p.id) }
        }}
      />
      {show && (
        <ul id={listId} role="listbox" aria-label="Patient results" className="absolute inset-x-0 top-full z-50 mt-2 max-h-[min(24rem,60dvh)] overflow-y-auto rounded-xl bg-raised p-1.5 shadow-lg">
          {results.length === 0 && <li className="px-3 py-3 text-callout text-muted">No patients match “{q.trim()}”. Try a name or an ID such as DEMO-0100.</li>}
          {results.map((p, i) => (
            <li
              key={p.id}
              id={`${listId}-${i}`}
              role="option"
              aria-selected={i === active}
              onMouseEnter={() => setActive(i)}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => go(p.id)}
              className={cn('flex cursor-pointer flex-col gap-1 rounded-md px-3 py-2.5 sm:flex-row sm:items-center sm:justify-between sm:gap-3', i === active && 'bg-sunken')}
            >
              <span className="min-w-0">
                <span className="block truncate text-callout font-semibold text-ink">{p.name} · {p.complaint}</span>
                <span className="num block text-footnote text-muted">{p.id} · age {p.age}</span>
              </span>
              <span className="shrink-0 sm:w-28 max-sm:*:flex-row max-sm:*:flex-wrap max-sm:*:items-center max-sm:*:gap-x-2"><LivePriority e={p} /></span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
