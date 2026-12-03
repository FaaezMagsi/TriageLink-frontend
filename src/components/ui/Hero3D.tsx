import { useRef, type PointerEvent as ReactPointerEvent } from 'react'
import { cn } from '@/lib/cn'
import { SeverityMark } from './SeverityMark'

const ROWS = ['Critical', 'High', 'Moderate'] as const

/** Sign-in hero: three frosted-glass cards floating at different depths, tilted in 3D, showing the product itself:
 *  a pulse trace, the triage queue with its priority meters, and a count of critical patients.
 *  Plain CSS 3D, no graphics library: only transform and opacity animate, so it runs on the graphics chip.
 *  It leans a little toward the mouse and holds still with Reduce Motion. Decorative only: no real patient data.
 *  Place it in a positioned parent; `className` positions and scales the object. */
export function Hero3D({ className }: { className?: string }) {
  const scene = useRef<HTMLDivElement>(null)
  const frame = useRef(0)

  const onMove = (e: ReactPointerEvent) => {
    if (e.pointerType !== 'mouse') return
    const el = scene.current
    if (!el) return
    const r = e.currentTarget.getBoundingClientRect()
    const x = ((e.clientX - r.left) / r.width - 0.5) * 2
    const y = ((e.clientY - r.top) / r.height - 0.5) * 2
    cancelAnimationFrame(frame.current)
    frame.current = requestAnimationFrame(() => { el.style.setProperty('--tx', x.toFixed(3)); el.style.setProperty('--ty', y.toFixed(3)) })
  }

  return (
    <div aria-hidden="true" onPointerMove={onMove} className="absolute inset-0 overflow-hidden">
      <div className={cn('hero-wrap', className)}>
        <div ref={scene} className="hero-scene">
          <span className="hero-glow" />

          {/* Back: pulse */}
          <div className="hero-card hero-a">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-medium uppercase tracking-[0.09em] text-white/50">Heart rate</span>
              <span className="size-1.5 rounded-full bg-white/40" />
            </div>
            <div className="mt-1.5 flex items-end gap-1.5">
              <span className="num text-[34px] font-semibold leading-none tracking-tight text-white">72</span>
              <span className="pb-0.5 text-[12px] text-white/50">bpm</span>
            </div>
            <svg viewBox="0 0 260 56" className="mt-3 h-[3.1rem] w-full" fill="none">
              <path d="M0 32 H48 l8 -7 l8 7 H90 l6 9 l10 -34 l10 46 l7 -21 H150 l8 -9 l8 9 H260" stroke="rgb(255 255 255 / 0.14)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              <path className="hero-ecg" pathLength="420" d="M0 32 H48 l8 -7 l8 7 H90 l6 9 l10 -34 l10 46 l7 -21 H150 l8 -9 l8 9 H260" stroke="#e9dfc4" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>

          {/* Middle: queue */}
          <div className="hero-card hero-b">
            <span className="text-[11px] font-medium uppercase tracking-[0.09em] text-white/50">Triage queue</span>
            <div className="mt-2.5 flex flex-col">
              {ROWS.map((level, i) => (
                <div key={level} className={cn('flex items-center gap-3 py-2.5', i > 0 && 'border-t border-white/10')}>
                  <SeverityMark level={level} unlit="bg-white/20" />
                  <span className="text-[13px] font-medium text-white/90">{level}</span>
                  <span className="ml-auto h-1.5 rounded-full bg-white/15" style={{ width: `${5.2 - i * 1.1}rem` }} />
                </div>
              ))}
            </div>
          </div>

          {/* Front: count */}
          <div className="hero-card hero-c">
            <span className="text-[11px] font-medium uppercase tracking-[0.09em] text-white/50">Critical, active</span>
            <div className="mt-1 flex items-end justify-between">
              <span className="num text-[44px] font-semibold leading-none tracking-tight text-white">6</span>
              <SeverityMark level="Critical" size="lg" className="mb-1" unlit="bg-white/20" />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
