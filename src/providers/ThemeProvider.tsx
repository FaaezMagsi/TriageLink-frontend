import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { flushSync } from 'react-dom'
import { ThemeContext, type ThemePreference } from './theme-context'

const KEY = 'triagelink-theme'
const prefersDark = () => window.matchMedia('(prefers-color-scheme: dark)').matches

const readStored = (): ThemePreference => {
  try {
    const v = localStorage.getItem(KEY)
    // First visit: light. A choice the person has made (including Match system) is remembered.
    return v === 'light' || v === 'dark' || v === 'system' ? v : 'light'
  } catch {
    return 'light'
  }
}

/** Put the theme on the page and keep the browser chrome (mobile address bar, installed-app title bar) in step with --bg. */
function applyTheme(dark: boolean) {
  const root = document.documentElement
  root.classList.toggle('dark', dark)
  let meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')
  if (!meta) { meta = document.createElement('meta'); meta.name = 'theme-color'; document.head.appendChild(meta) }
  meta.content = getComputedStyle(root).getPropertyValue('--bg').trim()
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [preference, setPref] = useState<ThemePreference>(readStored)
  const [systemDark, setSystemDark] = useState<boolean>(prefersDark)

  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const on = (e: MediaQueryListEvent) => setSystemDark(e.matches)
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [])

  const resolved: 'light' | 'dark' = preference === 'system' ? (systemDark ? 'dark' : 'light') : preference

  useEffect(() => { applyTheme(resolved === 'dark') }, [resolved])

  const setPreference = useCallback((p: ThemePreference) => {
    try {
      localStorage.setItem(KEY, p)
    } catch {
      /* storage can be blocked; the choice then lasts for this visit only */
    }
    const nextDark = p === 'system' ? prefersDark() : p === 'dark'
    const changesLook = document.documentElement.classList.contains('dark') !== nextDark
    let done = false
    const commit = () => { if (done) return; done = true; flushSync(() => setPref(p)); applyTheme(nextDark) }
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    // The browser takes one picture of the old look and one of the new, then cross-fades the two pictures on the GPU.
    // That costs the same on a ten-year-old phone as on a new laptop, because no element is animated individually.
    // Browsers without it (or Reduce Motion) switch instantly, which is also smooth: there is nothing to lag.
    if (changesLook && !calm && typeof document.startViewTransition === 'function') {
      document.startViewTransition(commit)
      // Safety net: if the browser never gets round to the transition (a throttled or hidden tab), still switch.
      window.setTimeout(commit, 700)
    } else setPref(p)
  }, [])

  const value = useMemo(() => ({ preference, resolved, setPreference }), [preference, resolved, setPreference])
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}
