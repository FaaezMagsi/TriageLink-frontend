import { useEffect, useRef, useState } from 'react'

/** True for a moment after `value` changes (never on first render). Used to highlight what just changed,
 *  so in a screen that updates by itself, staff can see which number or priority moved. */
export function useFlash(value: unknown, ms = 1400): boolean {
  const prev = useRef(value)
  const [on, setOn] = useState(false)
  useEffect(() => {
    if (Object.is(prev.current, value)) return
    prev.current = value
    setOn(true)
    const t = window.setTimeout(() => setOn(false), ms)
    return () => window.clearTimeout(t)
  }, [value, ms])
  return on
}
