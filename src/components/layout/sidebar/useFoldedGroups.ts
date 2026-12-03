import { useState } from 'react'
import { NAV_GROUPS, isNavActive } from '@/app/routes'

const KEY = 'triagelink-sidebar-folded'
const read = (): string[] => {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]')
    return Array.isArray(saved) ? saved.filter((v) => typeof v === 'string') : []
  } catch { return [] }
}

/** Which sidebar sections are folded, remembered between visits. Arriving on a screen opens its section,
 *  so the current place is never hidden; the person can fold it again. */
export function useFoldedGroups(pathname: string) {
  const [folded, setFolded] = useState(read)
  const [seen, setSeen] = useState<string | null>(null)

  if (seen !== pathname) {
    setSeen(pathname)
    const here = NAV_GROUPS.find((g) => g.items.some((i) => isNavActive(i.path, pathname)))?.label
    if (here && folded.includes(here)) setFolded(folded.filter((l) => l !== here))
  }

  const toggle = (label: string) => {
    const next = folded.includes(label) ? folded.filter((l) => l !== label) : [...folded, label]
    setFolded(next)
    try { localStorage.setItem(KEY, JSON.stringify(next)) } catch { /* choice lasts for this visit only */ }
  }

  return { isOpen: (label: string) => !folded.includes(label), toggle }
}
