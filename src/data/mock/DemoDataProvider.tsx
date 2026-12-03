import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { DemoDataContext } from './demo-data-context'
import { buildSnapshot, generatePlans, TICK_MS } from './generator'

const MAX_TICKS = 30

/** Holds the simulated department. "Refresh" advances the simulated clock; nothing is fetched. */
export function DemoDataProvider({ children }: { children: ReactNode }) {
  const [baseNow] = useState(() => Math.floor(Date.now() / 60000) * 60000)
  const plans = useMemo(() => generatePlans(baseNow), [baseNow])
  const [tick, setTick] = useState(0)
  const [updatedAt, setUpdatedAt] = useState(baseNow)
  const [refreshing, setRefreshing] = useState(false)
  const timer = useRef<number | undefined>(undefined)

  const snapshot = useMemo(() => buildSnapshot(plans, baseNow + tick * TICK_MS), [plans, baseNow, tick])

  const refresh = useCallback(() => {
    if (timer.current !== undefined) return
    setRefreshing(true)
    timer.current = window.setTimeout(() => {
      setTick((t) => Math.min(MAX_TICKS, t + 1))
      setUpdatedAt(Date.now())
      setRefreshing(false)
      timer.current = undefined
    }, 700)
  }, [])

  useEffect(() => () => window.clearTimeout(timer.current), [])

  const value = useMemo(() => ({ snapshot, updatedAt, refreshing, refresh }), [snapshot, updatedAt, refreshing, refresh])
  return <DemoDataContext.Provider value={value}>{children}</DemoDataContext.Provider>
}
