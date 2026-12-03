import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { transitionTo } from './view-transition'

/** Gives every in-app link the screen transition (see view-transition.ts). Browsers without the feature, and people
 *  who prefer reduced motion, are left with the page's own short fade. */
export function ViewTransitionLinks() {
  const navigate = useNavigate()

  useEffect(() => {
    if (typeof document.startViewTransition !== 'function') return
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)')

    const onClick = (e: MouseEvent) => {
      if (calm.matches || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
      const a = (e.target as Element | null)?.closest<HTMLAnchorElement>('a[href]')
      if (!a || (a.target && a.target !== '_self') || a.hasAttribute('download')) return
      const url = new URL(a.href, window.location.href)
      if (url.origin !== window.location.origin) return
      const here = window.location.pathname + window.location.search
      // Same screen, or a jump to a spot on this page: let the browser handle it.
      if (url.pathname + url.search === here) return

      // Stop the router's own navigation (the link's other click handlers still run), then navigate inside the transition.
      e.preventDefault()
      transitionTo(navigate, url.pathname + url.search + url.hash, a)
    }

    document.addEventListener('click', onClick, true)
    return () => document.removeEventListener('click', onClick, true)
  }, [navigate])

  return null
}
