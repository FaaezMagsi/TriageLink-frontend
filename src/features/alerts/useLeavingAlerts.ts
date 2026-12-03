import { useCallback, useState } from 'react'
import type { CenterAlert } from '@/data/mock/alerts-center'

/** A resolved alert is saved at once, but its row stays where it was for a moment: long enough to show the tick,
 *  then it closes up and leaves. Nothing the person did is ever waiting on an animation. */
export function useLeavingAlerts(list: CenterAlert[], all: CenterAlert[]) {
  const [leaving, setLeaving] = useState<{ id: string; index: number }[]>([])
  const keep = useCallback((id: string, index: number) => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    setLeaving((l) => [...l.filter((x) => x.id !== id), { id, index }])
  }, [])
  const release = useCallback((id: string) => setLeaving((l) => l.filter((x) => x.id !== id)), [])

  const rows = list.filter((a) => !leaving.some((x) => x.id === a.id))
  for (const x of [...leaving].sort((a, b) => a.index - b.index)) {
    const alert = all.find((a) => a.id === x.id)
    if (alert) rows.splice(x.index, 0, alert)
  }
  return { rows, isLeaving: (id: string) => leaving.some((x) => x.id === id), keep, release }
}
