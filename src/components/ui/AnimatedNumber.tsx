import { useEffect, useRef, useState } from 'react'
import { animate, motion, useInView, useMotionValue, useReducedMotion, useTransform } from 'framer-motion'
import { cn } from '@/lib/cn'
import { useFlash } from '@/hooks/useFlash'

/** A number that counts to its value, then follows changes with a calm spring (no overshoot).
 *  It counts up from zero only when the app first opens. After that, moving between screens shows each number
 *  straight away: replaying the count on every screen reads as the page rendering twice.
 *  With Reduce Motion on, or for text such as "12 min", it simply shows the value. */
export function AnimatedNumber({ value, className }: { value: number | string; className?: string }) {
  const reduce = useReducedMotion()
  const numeric = typeof value === 'number' && Number.isFinite(value)
  const ref = useRef<HTMLSpanElement>(null)
  // Count when the number is actually on screen, so a figure far down the page still gets its moment.
  const seen = useInView(ref, { once: true, margin: '0px 0px -6% 0px' })
  const flashing = useFlash(value)
  // performance.now() is the time since the page loaded: only the opening couple of seconds get the count-up.
  const [intro] = useState(() => performance.now() < 2500)
  const mv = useMotionValue(!intro && typeof value === 'number' && Number.isFinite(value) ? value : 0)
  const label = useTransform(mv, (v) => Math.round(v).toLocaleString())

  useEffect(() => {
    if (!numeric) return
    if (reduce) { mv.set(value); return }
    if (intro && !seen) {
      // Safety net: if the browser never says the number is on screen (a throttled or hidden tab), still show the true value.
      const t = window.setTimeout(() => mv.set(value), 1500)
      return () => window.clearTimeout(t)
    }
    const controls = animate(mv, value, { type: 'spring', bounce: 0, duration: 0.9 })
    return () => controls.stop()
  }, [value, numeric, reduce, seen, intro, mv])

  if (!numeric) return <span className={className}>{value}</span>
  return <motion.span ref={ref} className={cn(className, flashing && 'animate-flash')} aria-label={String(value)}>{label}</motion.span>
}
