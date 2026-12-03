import { useEffect, type RefObject } from 'react'

const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])'

let sheets = 0
let locks = 0
let saved = { overflow: '', paddingRight: '' }

/** Stops the page scrolling behind a dialog. The scrollbar disappears when scrolling is locked, which would shove the
 *  whole page sideways by its width, so that width is kept as padding while locked. */
function lockScroll() {
  const html = document.documentElement
  if (locks++ > 0) return
  saved = { overflow: html.style.overflow, paddingRight: html.style.paddingRight }
  const bar = window.innerWidth - html.clientWidth
  html.style.overflow = 'hidden'
  if (bar > 0) html.style.paddingRight = `${bar}px`
}
function unlockScroll() {
  const html = document.documentElement
  if (--locks > 0) return
  locks = 0
  html.style.overflow = saved.overflow
  html.style.paddingRight = saved.paddingRight
}

/** Shared by dialogs and the mobile drawer: Esc closes, Tab stays inside, focus returns to the opener, page does not scroll behind.
 *  With `depth`, the page behind steps back while it is open (dialogs yes, the navigation drawer no). */
export function useDialogBehavior(open: boolean, onClose: () => void, panel: RefObject<HTMLElement | null>, depth = false) {
  useEffect(() => {
    if (!open) return
    const html = document.documentElement
    if (depth) {
      sheets++
      html.style.setProperty('--sheet-origin', `${window.scrollY + window.innerHeight / 2}px`)
      html.dataset.sheet = '1'
    }
    const opener = document.activeElement as HTMLElement | null
    lockScroll()
    panel.current?.querySelector<HTMLElement>(FOCUSABLE)?.focus()

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.stopPropagation(); onClose(); return }
      if (e.key !== 'Tab' || !panel.current) return
      const items = [...panel.current.querySelectorAll<HTMLElement>(FOCUSABLE)]
      if (!items.length) return
      const first = items[0]!, last = items[items.length - 1]!
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus() }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() }
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      unlockScroll()
      if (depth && --sheets <= 0) { sheets = 0; delete html.dataset.sheet }
      opener?.focus?.()
    }
  }, [open, onClose, panel, depth])
}
