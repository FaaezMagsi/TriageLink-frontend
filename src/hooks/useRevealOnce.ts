import { useEffect, useRef, useState } from 'react'

/** Things that have already been drawn during this visit to the app. */
const played = new Set<string>()

const still = () => typeof IntersectionObserver === 'undefined' || window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** Draw a chart or bar the first time it is seen, and never again. Coming back to a screen shows it already drawn,
 *  so navigation never looks like a second render. With Reduce Motion on nothing animates.
 *  Put `ref` on the box and `className` with it; the animation itself is CSS (see index.css, "DRAW ONCE"). */
export function useRevealOnce<T extends HTMLElement = HTMLDivElement>(id: string | undefined) {
  const ref = useRef<T>(null)
  const [phase, setPhase] = useState<'wait' | 'play' | 'done'>(() => (!id || played.has(id) || still() ? 'done' : 'wait'))

  useEffect(() => {
    const el = ref.current
    if (!id || !el || phase === 'done') return
    if (phase === 'play') {
      const t = window.setTimeout(() => setPhase('done'), 1500)
      return () => window.clearTimeout(t)
    }
    let reported = false
    const io = new IntersectionObserver(([entry]) => {
      reported = true
      if (!entry?.isIntersecting) return
      io.disconnect()
      played.add(id)
      setPhase('play')
    }, { threshold: 0.25 })
    io.observe(el)
    // A visible page reports within a frame. If nothing is ever reported, show the finished drawing.
    const failsafe = window.setTimeout(() => { if (!reported) setPhase('done') }, 2000)
    return () => { io.disconnect(); window.clearTimeout(failsafe) }
  }, [id, phase])

  return { ref, className: phase === 'done' ? '' : phase === 'wait' ? 'draw-once draw-wait' : 'draw-once' }
}
