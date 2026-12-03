import { useLayoutEffect, useRef, type RefObject } from 'react'

interface Seen { x: number; y: number; w: number; h: number; node: HTMLElement; cells: number[] }

const EASE = 'cubic-bezier(0.32, 0.72, 0, 1)'

/** A copy of a row that has just been filtered away, fading where it used to be. It is only a picture:
 *  hidden from assistive technology, and nothing in it can be clicked or focused. */
function ghost(s: Seen, list: HTMLElement, origin: DOMRect) {
  const copy = s.node.cloneNode(true) as HTMLElement
  copy.removeAttribute('data-flip')
  copy.removeAttribute('data-hero-row')
  const box = document.createElement(s.node.tagName === 'TR' ? 'table' : 'ul')
  box.className = s.node.tagName === 'TR' ? (list.closest('table')?.className ?? '') : 'bg-surface'
  box.setAttribute('aria-hidden', 'true')
  box.inert = true
  Object.assign(box.style, { position: 'fixed', left: `${origin.left + s.x}px`, top: `${origin.top + s.y}px`, width: `${s.w}px`, minWidth: '0', height: `${s.h}px`, margin: '0', padding: '0', listStyle: 'none', pointerEvents: 'none', zIndex: '1', tableLayout: 'fixed', borderCollapse: 'collapse', textAlign: 'left' })
  if (s.node.tagName === 'TR') {
    ;[...copy.children].forEach((c, i) => { (c as HTMLElement).style.width = `${s.cells[i] ?? 0}px` })
    box.appendChild(document.createElement('tbody')).appendChild(copy)
  } else box.appendChild(copy)
  document.body.appendChild(box)
  const fade = box.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(0.98)' }], { duration: 150, easing: EASE, fill: 'forwards' })
  fade.onfinish = fade.oncancel = () => box.remove()
  window.setTimeout(() => box.remove(), 600) // a hidden tab may never report the end
}

/** Filtering and sorting a list should move rows, not swap them: rows that stay slide to their new place,
 *  new ones fade in, and removed ones fade out. Put `ref` on the list (ul or tbody) and `data-flip={id}` on each row.
 *  Only transform and opacity are animated, and nothing moves with Reduce Motion on. */
export function useFlipList<T extends HTMLElement>({ enterFrom = 8, onNew }: { enterFrom?: number; onNew?: (row: HTMLElement, key: string) => void } = {}): RefObject<T | null> {
  const ref = useRef<T>(null)
  const memory = useRef<{ list: HTMLElement; order: string; rows: Map<string, Seen> } | null>(null)

  useLayoutEffect(() => {
    const list = ref.current
    // Hidden at this screen size (the table on phones, the cards on desktop): nothing to remember.
    if (!list || list.getClientRects().length === 0) { memory.current = null; return }
    const origin = list.getBoundingClientRect()
    const nodes = [...list.querySelectorAll<HTMLElement>(':scope > [data-flip]')]
    const order = nodes.map((n) => n.dataset.flip).join('|')
    const before = memory.current?.list === list ? memory.current : null
    // An unrelated re-render while rows are still moving must not cut the movement short.
    if (before?.order === order && nodes.some((n) => n.getAnimations().length > 0)) return
    const rows = new Map<string, Seen>()
    for (const node of nodes) {
      node.getAnimations().forEach((a) => a.cancel()) // measure where the row really belongs
      const r = node.getBoundingClientRect()
      rows.set(node.dataset.flip!, { x: r.left - origin.left, y: r.top - origin.top, w: r.width, h: r.height, node, cells: node.tagName === 'TR' ? [...node.children].map((c) => c.getBoundingClientRect().width) : [] })
    }
    memory.current = { list, order, rows }
    if (!before || before.order === order || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    // A row that closed itself up (data-gone) has already moved its neighbours. Replaying that would make them jump.
    if ([...before.rows].some(([key, s]) => !rows.has(key) && s.node.dataset.gone)) return

    let kept = 0
    for (const [key, now] of rows) {
      const old = before.rows.get(key)
      if (!old) {
        now.node.animate([{ opacity: 0, transform: `translateY(${enterFrom}px)` }, { opacity: 1, transform: 'none' }], { duration: 320, delay: 60, easing: EASE, fill: 'backwards' })
        onNew?.(now.node, key)
        continue
      }
      kept++
      const dy = old.y - now.y
      if (Math.abs(dy) > 1) now.node.animate([{ transform: `translateY(${dy}px)` }, { transform: 'none' }], { duration: 400, easing: EASE })
    }
    // A whole new page of results is not a removal: ghosts of every old row would only blur the new ones.
    if (kept === 0) return
    const at = list.getBoundingClientRect()
    for (const [key, old] of before.rows) {
      const top = at.top + old.y
      if (!rows.has(key) && top < window.innerHeight && top + old.h > 0) ghost(old, list, at)
    }
  })

  return ref
}
