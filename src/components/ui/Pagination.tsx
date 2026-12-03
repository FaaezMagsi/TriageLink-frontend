import type { ReactNode } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { cn } from '@/lib/cn'
import { Select } from './Select'

/** Every page number when there are few, otherwise the first, the last and the neighbours of the current one. */
function pageWindow(page: number, pages: number): (number | '…')[] {
  if (pages <= 7) return Array.from({ length: pages }, (_, i) => i + 1)
  const set = new Set([1, pages, page - 1, page, page + 1])
  const nums = [...set].filter((n) => n >= 1 && n <= pages).sort((a, b) => a - b)
  const out: (number | '…')[] = []
  nums.forEach((n, i) => { if (i && n - nums[i - 1]! > 1) out.push('…'); out.push(n) })
  return out
}

const STEP = 'grid size-11 place-items-center rounded-full border border-line bg-surface hover:bg-sunken disabled:opacity-40 disabled:hover:bg-surface'

interface PaginationProps {
  page: number
  pages: number
  onPage: (page: number) => void
  /** What is on screen, for example "Showing 1–10 of 40 patients". Announced when it changes. */
  summary: ReactNode
  /** A button for each page. Without it the position is written out. */
  numbered?: boolean
  perPage?: { value: number; options: readonly number[]; onChange: (value: string) => void }
}

export function Pagination({ page, pages, onPage, summary, numbered, perPage }: PaginationProps) {
  return (
    <nav aria-label="Pagination" className="flex flex-col items-center justify-between gap-4 sm:flex-row">
      <p className="text-callout text-muted" aria-live="polite">{summary}</p>
      <div className="flex flex-wrap items-center justify-center gap-1.5 sm:gap-2">
        <button type="button" aria-label="Previous page" disabled={page === 1} onClick={() => onPage(page - 1)} className={STEP}><ChevronLeft className="size-5" aria-hidden="true" /></button>
        {numbered
          ? pageWindow(page, pages).map((n, i) => n === '…'
            ? <span key={`g${i}`} className="px-1 text-muted" aria-hidden="true">…</span>
            : <button key={n} type="button" aria-label={`Page ${n}`} aria-current={n === page ? 'page' : undefined} onClick={() => onPage(n)} className={cn('num grid h-11 min-w-11 place-items-center rounded-full border px-3 text-callout font-semibold', n === page ? 'border-transparent bg-primary text-primary-ink' : 'border-line bg-surface text-ink hover:bg-sunken')}>{n}</button>)
          : <span className="num px-2 text-callout text-ink-2">Page {page} of {pages}</span>}
        <button type="button" aria-label="Next page" disabled={page === pages} onClick={() => onPage(page + 1)} className={STEP}><ChevronRight className="size-5" aria-hidden="true" /></button>
        {perPage && <div className="w-36 sm:ml-2"><Select aria-label="Rows per page" value={String(perPage.value)} onChange={(e) => perPage.onChange(e.target.value)} className="h-11 text-callout">{perPage.options.map((n) => <option key={n} value={n}>{n} / page</option>)}</Select></div>}
      </div>
    </nav>
  )
}
