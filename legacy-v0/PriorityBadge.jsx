import { LEVEL_STYLE } from '../lib/triage'

export default function PriorityBadge({ level, size = 'sm' }) {
  const s = LEVEL_STYLE[level]
  const big = size === 'lg'
  return (
    <span className={`inline-flex items-center gap-2 rounded-full font-semibold ${big ? 'px-4 py-1.5 text-base' : 'px-2.5 py-0.5 text-xs'} ${s.text}`}
      style={{ background: 'color-mix(in srgb, currentColor 13%, transparent)' }}>
      <span className={`rounded-full ${s.bg} ${big ? 'size-2.5' : 'size-2'} ${level === 'Critical' ? 'crit-pulse' : ''}`} />
      {level}
    </span>
  )
}
