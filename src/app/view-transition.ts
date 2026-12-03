import { useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { onRouteDrawn } from './route-signal'

/** Moving between screens is drawn by the browser from two pictures, the old page and the new one, so it stays
 *  smooth on slow devices. Three kinds of movement:
 *  - into a record: the new page pushes in from the right, as in iOS;
 *  - back out of it: the same path in reverse;
 *  - between sections (sidebar, tab bar): a calm cross-fade.
 *  When a row that names a patient is opened, the name and priority travel from the row into the record's header.
 *
 *  The important detail: the router draws a new screen a moment after the click. The picture of the "new" page must
 *  be taken only after that has happened, so the transition waits for AppShell to say the screen is on the page. */

/** 0: a section. 1: a patient record. 2: an assessment of that patient. */
function depth(path: string): number {
  if (path.startsWith('/ml-triage/')) return 2
  if (path.startsWith('/patients/') && path !== '/patients/new') return 1
  return 0
}
const recordId = (path: string) => (depth(path) > 0 ? decodeURIComponent(path.split('/')[2] ?? '') : '')

const PARTS = ['name', 'priority'] as const

/** Names the parts of a row so the browser can pair them with the record's header. Returns false if there are none. */
function mark(row: Element, named: HTMLElement[]): boolean {
  for (const part of PARTS) {
    const el = row.querySelector<HTMLElement>(`[data-hero="${part}"]`)
    if (!el || el.getClientRects().length === 0) continue
    el.style.viewTransitionName = `hero-${part}`
    named.push(el)
  }
  return named.length > 0
}

/** The row for this record, if the list being returned to shows it on screen. */
function rowOnScreen(id: string): Element | undefined {
  return [...document.querySelectorAll(`[data-hero-row="${CSS.escape(id)}"]`)].find((el) => {
    const r = el.getBoundingClientRect()
    return r.height > 0 && r.bottom > 0 && r.top < window.innerHeight
  })
}

let running = 0

/** `openFrom`: the new screen opens outward from this element (used once, when signing in). */
export function transitionTo(navigate: (to: string) => void, to: string, source?: Element | null, openFrom?: Element | null) {
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  if (calm || typeof document.startViewTransition !== 'function') { navigate(to); return }

  const from = window.location.pathname
  const target = new URL(to, window.location.href).pathname
  // Sidebar, tab bar and top bar switch sections, whatever the depth of the screen being left.
  const switching = !!source?.closest('aside, nav[aria-label="Primary"], .island')
  const move = openFrom ? 'enter' : switching || depth(target) === depth(from) ? '1' : depth(target) > depth(from) ? 'push' : 'pop'

  const root = document.documentElement
  if (openFrom) {
    const r = openFrom.getBoundingClientRect()
    root.style.setProperty('--vt-x', `${r.left + r.width / 2}px`)
    root.style.setProperty('--vt-y', `${r.top + r.height / 2}px`)
  }
  const mine = ++running
  const named: HTMLElement[] = []
  const clear = () => { named.splice(0).forEach((el) => { el.style.viewTransitionName = '' }) }

  const row = move === 'push' ? source?.closest('[data-hero-row]') : null
  const sameRecord = recordId(from) !== '' && recordId(from) === recordId(target)
  // From a list row, or between two screens of the same patient, or back to the row it came from.
  if ((row && mark(row, named)) || sameRecord || (move === 'pop' && recordId(from))) root.dataset.vtHero = '1'
  else delete root.dataset.vtHero
  root.dataset.vt = move

  let started = false
  const start = () => { if (started) return false; started = true; navigate(to); return true }
  const t = document.startViewTransition(() => new Promise<void>((resolve) => {
    if (!start()) { resolve(); return }
    onRouteDrawn(() => {
      clear() // the old row's names must be gone before the new page is pictured
      if (move === 'pop' && depth(target) === 0) {
        const back = rowOnScreen(recordId(from))
        if (back) mark(back, named)
      }
      resolve()
    })
    // Never leave the page frozen on the old picture: carry on if the new screen takes unusually long.
    window.setTimeout(resolve, 1200)
  }))
  // Safety net: if the browser never gets round to the transition (a throttled or hidden tab), still navigate.
  window.setTimeout(start, 700)
  const done = () => { clear(); if (mine === running) { delete root.dataset.vt; delete root.dataset.vtHero } }
  void t.ready.catch(() => { /* skipped transitions are fine: the navigation still happens */ })
  void t.finished.then(done, done)
}

/** For rows and buttons that navigate from code. Pass the clicked element so a patient's name can travel with it. */
export function useAppNavigate() {
  const navigate = useNavigate()
  return useCallback((to: string, source?: Element | null) => transitionTo(navigate, to, source), [navigate])
}
