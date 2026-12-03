import type { ReactNode } from 'react'
import { motion } from 'framer-motion'
import { ChevronDown } from 'lucide-react'
import { spring } from '@/design/motion'
import { cn } from '@/lib/cn'
import { AlertCount } from './SidebarItem'

interface Props {
  id: string
  label: string
  open: boolean
  onToggle: () => void
  /** Icon rail: every row shows, and a short hairline stands in for the title. */
  collapsed: boolean
  first: boolean
  /** Critical alerts inside the group, shown on the title while the group is folded away. */
  count: number
  children: ReactNode
}

/** A titled section of the sidebar that folds, as sections do in the macOS sidebar. */
export function SidebarGroup({ id, label, open, onToggle, collapsed, first, count, children }: Props) {
  const shown = open || collapsed
  return (
    <div>
      {/* The same height in both widths, so rows never move up or down on collapse */}
      <div className="relative h-9 [@media(max-height:700px)]:h-7">
        {collapsed && !first && <div role="separator" className="absolute inset-x-3 top-1/2 h-px bg-side-divider" />}
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={shown}
          aria-controls={`${id}-rows`}
          aria-label={!shown && count > 0 ? `${label}, ${count} critical` : undefined}
          className={cn(
            'group/head absolute inset-x-0 bottom-0.5 flex h-7 items-center gap-2 rounded-md px-2.5 text-left text-footnote font-medium text-side-label transition-[color,opacity,visibility] transition-ios hover:text-ink focus-visible:-outline-offset-2 pointer-coarse:h-8',
            collapsed && 'invisible opacity-0',
          )}
        >
          <span id={`${id}-title`} className="min-w-0 flex-1 truncate">{label}</span>
          {!shown && count > 0 && <AlertCount count={count} />}
          {/* Quiet until wanted: a folded section always shows its chevron */}
          <ChevronDown aria-hidden="true" className={cn('size-3.5 transition-[rotate,opacity] transition-ios', shown ? 'opacity-0 group-hover/head:opacity-100 group-focus-visible/head:opacity-100 pointer-coarse:opacity-100' : '-rotate-90 opacity-100')} />
        </button>
      </div>
      <motion.div
        id={`${id}-rows`}
        initial={false}
        // Clipped only while folding or folded: at rest the selection can glide in from another section.
        animate={shown ? { height: 'auto', opacity: 1, transitionEnd: { overflow: 'visible' } } : { height: 0, opacity: 0, overflow: 'hidden' }}
        transition={spring}
        inert={!shown}
      >
        <ul aria-labelledby={`${id}-title`} className="flex flex-col gap-nav-gap">{children}</ul>
      </motion.div>
    </div>
  )
}
