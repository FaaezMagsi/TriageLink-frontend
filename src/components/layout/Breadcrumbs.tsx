import { Link, useLocation } from 'react-router-dom'
import { ChevronRight } from 'lucide-react'
import { getCrumbs, isNavActive, NAV_GROUPS, type Crumb } from '@/app/routes'
import { cn } from '@/lib/cn'

/** Where you are: the sidebar group, then the screen. Nested screens show their parent as a link instead. */
export function Breadcrumbs() {
  const { pathname } = useLocation()
  const { crumbs, section } = getCrumbs(pathname)
  const trail: Crumb[] = section ? [{ label: section }, ...crumbs] : crumbs
  // The screen's own icon, in a small tinted tile, so the bar always shows where you are at a glance.
  const Glyph = NAV_GROUPS.flatMap((g) => g.items).find((r) => isNavActive(r.path, pathname))?.Icon
  return (
    <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-2.5">
      {Glyph && <span className="grid size-8 shrink-0 place-items-center rounded-[10px] bg-accent-tint text-accent-ink" aria-hidden="true"><Glyph className="size-[18px]" /></span>}
      <ol className="flex items-center gap-1.5 text-callout">
        {trail.map((c, i) => {
          const last = i === trail.length - 1
          return (
            <li key={c.label} className="flex min-w-0 items-center gap-1.5">
              {i > 0 && <ChevronRight className="size-3.5 shrink-0 text-faint" aria-hidden="true" />}
              {c.to && !last
                ? <Link to={c.to} className="truncate rounded-xs text-muted transition-colors hover:text-ink">{c.label}</Link>
                : <span aria-current={last ? 'page' : undefined} className={cn(last ? 'text-headline text-ink' : 'text-muted', 'truncate')}>{c.label}</span>}
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
