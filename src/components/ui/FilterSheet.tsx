import { useState, type ReactNode } from 'react'
import { SlidersHorizontal, X } from 'lucide-react'
import { Button } from './Button'
import { PrimaryButton } from './Buttons'
import { Chip } from './Chip'
import { Modal } from './Modal'

export interface AppliedFilter { label: string; onRemove: () => void }

interface Props {
  /** How many filters are set inside the sheet (shown on the button). */
  count: number
  resultLabel: string
  onReset: () => void
  /** Filters that are on but not visible on the page, so nothing narrows the list without saying so. */
  applied: AppliedFilter[]
  children: ReactNode
}

/** One "Filters" button. Everything beyond search and priority lives one level down, in a sheet.
 *  Changes apply at once, so the list beside the panel updates while you choose. */
export function FilterButton({ count, resultLabel, onReset, applied, children }: Props) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <Button variant="secondary" onClick={() => setOpen(true)} aria-haspopup="dialog" leftIcon={<SlidersHorizontal className="size-5" aria-hidden="true" />}>
        Filters
        {count > 0 && <span className="num ml-1 grid min-w-6 place-items-center rounded-full bg-primary px-1.5 text-footnote font-semibold leading-6 text-primary-ink">{count}<span className="sr-only"> active</span></span>}
      </Button>
      {applied.length > 0 && (
        <ul aria-label="Applied filters" className="order-last flex w-full flex-wrap gap-2">
          {applied.map((f) => (
            <li key={f.label}>
              <button type="button" onClick={f.onRemove} className="inline-flex h-9 items-center gap-2 rounded-full bg-sunken px-3.5 text-footnote font-semibold text-ink hover:bg-line pointer-coarse:h-11">
                {f.label}<X className="size-3.5" aria-hidden="true" /><span className="sr-only">Remove</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Filters"
        placement="side"
        footer={<><Button variant="secondary" onClick={onReset}>Reset</Button><PrimaryButton onClick={() => setOpen(false)}>Show {resultLabel}</PrimaryButton></>}
      >
        <div className="flex flex-col gap-6">{children}</div>
      </Modal>
    </>
  )
}

/** A titled set of choices. Chips instead of dropdowns: every option is visible and one tap away. */
export function FilterGroup<T extends string>({ title, note, options, selected, onPick }: { title: string; note?: string; options: { value: T; label: string }[]; selected: readonly T[]; onPick: (v: T) => void }) {
  return (
    <div role="group" aria-label={title}>
      <h3 className="mb-2.5 text-callout font-semibold text-muted">{title}</h3>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => <Chip key={o.value} pressed={selected.includes(o.value)} onClick={() => onPick(o.value)}>{o.label}</Chip>)}
      </div>
      {note && <p className="mt-2.5 text-footnote text-muted">{note}</p>}
    </div>
  )
}
