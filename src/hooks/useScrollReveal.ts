import { useLayoutEffect, type RefObject } from 'react'

/** Scroll reveal: things below the fold fade and rise into place as you scroll to them.
 *  It watches the direct children of `ref` and anything inside marked `data-reveal`.
 *  - Items already on screen when the page appears are left alone. Arriving on a page is the route transition's job;
 *    hiding them again here would make every navigation animate twice.
 *  - Items further down wait, then arrive as you scroll to them. Each one appears once.
 *  - With Reduce Motion on, nothing animates at all.
 *  Cost: one IntersectionObserver per page, no scroll listeners, and the animated styles (opacity, transform) are
 *  removed again after each item has arrived, so nothing keeps a layer in memory. */
export function useScrollReveal(ref: RefObject<HTMLElement | null>) {
  useLayoutEffect(() => {
    const root = ref.current
    if (!root || typeof IntersectionObserver === 'undefined') return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    const seen = new WeakSet<Element>()
    const timers = new Set<number>()

    const finish = (el: HTMLElement) => {
      const t = window.setTimeout(() => {
        el.classList.remove('rv', 'rv-in')
        el.style.transitionDelay = ''
        timers.delete(t)
      }, 1100)
      timers.add(t)
    }

    // Safety net: if the browser never reports anything (a throttled or hidden tab), show everything rather than
    // leave the page blank. A visible page reports within a frame, so this never fires in normal use.
    let reported = false
    const failsafe = window.setTimeout(() => {
      if (reported) return
      io.disconnect()
      root.querySelectorAll('.rv').forEach((el) => el.classList.remove('rv', 'rv-in'))
    }, 2000)
    timers.add(failsafe)

    const io = new IntersectionObserver((entries) => {
      reported = true
      // Everything that arrives in the same moment is staggered, top to bottom.
      const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)
      visible.forEach((entry, i) => {
        const el = entry.target as HTMLElement
        io.unobserve(el)
        el.style.transitionDelay = `${Math.min(i, 6) * 60}ms`
        requestAnimationFrame(() => { el.classList.add('rv-in'); finish(el) })
      })
    }, { threshold: 0.06, rootMargin: '0px 0px -6% 0px' })

    const scan = () => {
      const targets = [...root.children, ...root.querySelectorAll('[data-reveal]')]
      const fold = window.innerHeight * 0.94
      for (const el of targets) {
        if (seen.has(el)) continue
        seen.add(el)
        if (el.getBoundingClientRect().top < fold) continue // already on screen: leave it exactly as it is
        el.classList.add('rv') // hidden before the next paint, so there is no flash
        io.observe(el)
      }
    }
    scan()
    // Pages fill in as data arrives, so watch for new children.
    const mo = new MutationObserver(scan)
    mo.observe(root, { childList: true, subtree: true })

    return () => {
      io.disconnect()
      mo.disconnect()
      timers.forEach((t) => window.clearTimeout(t))
      root.querySelectorAll('.rv').forEach((el) => el.classList.remove('rv', 'rv-in'))
      root.querySelectorAll<HTMLElement>('[style*="transition-delay"]').forEach((el) => { el.style.transitionDelay = '' })
    }
  }, [ref])
}
