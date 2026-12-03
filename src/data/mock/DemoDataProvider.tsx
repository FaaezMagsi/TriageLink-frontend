import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { DemoDataContext } from './demo-data-context'
import { demoAhead, demoNow, moveDemoClock } from './demo-clock'
import { buildSnapshot, generatePlans, TICK_MS } from './generator'

const MIN = 60_000
const MAX_REFRESH_JUMPS = 30
const thisMinute = () => Math.floor(demoNow() / MIN) * MIN

/** Holds the simulated department. It follows the demo clock minute by minute, and "Refresh" moves that clock ahead.
 *  Nothing is fetched. */
export function DemoDataProvider({ children }: { children: ReactNode }) {
  const [clock, setClock] = useState(() => ({ now: thisMinute(), ahead: demoAhead() }))
  const [baseNow] = useState(() => clock.now)
  const plans = useMemo(() => generatePlans(baseNow), [baseNow])
  const [refreshing, setRefreshing] = useState(false)
  const timer = useRef<number | undefined>(undefined)
  const jumps = useRef(0)

  const snapshot = useMemo(() => buildSnapshot(plans, clock.now), [plans, clock.now])

  // Returning the same object when nothing moved means screens only redraw once a minute.
  const sync = useCallback(() => setClock((c) => {
    const now = thisMinute()
    return now === c.now && demoAhead() === c.ahead ? c : { now, ahead: demoAhead() }
  }), [])
  const advanceClock = useCallback((ms: number) => { moveDemoClock(ms); sync() }, [sync])

  useEffect(() => {
    const id = window.setInterval(sync, 1000)
    return () => window.clearInterval(id)
  }, [sync])

  const refresh = useCallback(() => {
    if (timer.current !== undefined) return
    setRefreshing(true)
    timer.current = window.setTimeout(() => {
      if (jumps.current < MAX_REFRESH_JUMPS) { jumps.current++; advanceClock(TICK_MS) } else sync()
      setRefreshing(false)
      timer.current = undefined
    }, 700)
  }, [advanceClock, sync])

  useEffect(() => () => window.clearTimeout(timer.current), [])

  const value = useMemo(() => ({ snapshot, ahead: clock.ahead, refreshing, refresh, advanceClock }), [snapshot, clock.ahead, refreshing, refresh, advanceClock])
  return <DemoDataContext.Provider value={value}>{children}</DemoDataContext.Provider>
}
