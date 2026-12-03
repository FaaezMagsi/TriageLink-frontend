import { useLayoutEffect, useState, type ReactElement } from 'react'
import { ResponsiveContainer } from 'recharts'
import { useRevealOnce } from '@/hooks/useRevealOnce'
import { cn } from '@/lib/cn'

/** How a chart is drawn the first time it is seen: a line, a donut, upright bars or bars lying down. */
export interface ChartReveal { id: string; kind: 'draw' | 'sweep' | 'rise' | 'across' }

/** A chart that is drawn once, at its real size.
 *  The usual ResponsiveContainer draws first at a placeholder size and only then measures its box, so on every visit a
 *  chart appears narrow and then jumps wide: a visible second render. Here the box is measured before the first paint,
 *  so the chart's first frame is already its final size. The parent decides the height (for example h-64). */
export function MeasuredChart({ children, reveal }: { children: ReactElement; reveal?: ChartReveal }) {
  const { ref: box, className } = useRevealOnce(reveal?.id)
  const [size, setSize] = useState<{ w: number; h: number } | null>(null)

  useLayoutEffect(() => {
    const el = box.current
    if (!el) return
    const read = () => {
      const r = el.getBoundingClientRect()
      const w = Math.round(r.width)
      const h = Math.round(r.height)
      setSize((s) => (s && s.w === w && s.h === h ? s : { w, h }))
    }
    read() // before the first paint
    const ro = new ResizeObserver(read)
    ro.observe(el)
    return () => ro.disconnect()
  }, [box])

  return (
    <div ref={box} className={cn('h-full w-full min-w-0', className && `${className} chart-${reveal?.kind}`)}>
      {size && size.w > 0 && size.h > 0 && (
        <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: size.w, height: size.h }}>{children}</ResponsiveContainer>
      )}
    </div>
  )
}
