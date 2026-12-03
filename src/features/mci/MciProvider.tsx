import { useCallback, useMemo, useState, type ReactNode } from 'react'
import { demoNow } from '@/data/mock/demo-clock'
import { CURRENT_STAFF } from '@/data/mock/issues'
import { useDemoData } from '@/data/mock'
import { haptic } from '@/lib/haptics'
import type { Incident, LogEntry } from '@/data/mock/mci-sim'
import { MciContext, type ActivationInput } from './mci-context'

/** Holds the demo incident in memory. MCI is only ever activated by a person completing the activation steps. */
export function MciProvider({ children }: { children: ReactNode }) {
  const [incident, setIncident] = useState<Incident | null>(null)
  const [elapsed, setElapsed] = useState(0)
  const [staffEvents, setEvents] = useState<LogEntry[]>([])

  const { advanceClock } = useDemoData()

  const log = useCallback((text: string) => setEvents((l) => [...l, { id: `s${demoNow()}-${l.length}`, at: demoNow(), text, source: 'staff' }]), [])

  const value = useMemo(() => ({
    incident, elapsed, staffEvents,
    activate: (i: ActivationInput) => { haptic('alert'); setElapsed(0); setEvents([]); setIncident({ ...i, activatedAt: demoNow(), status: 'active', stoodDownAt: null, stoodDownNote: null }) },
    // The exercise runs on the same clock as the department, so its log never gets ahead of the top bar.
    advance: (m: number) => { const next = Math.min(120, elapsed + m); advanceClock((next - elapsed) * 60_000); setElapsed(next); log(`${CURRENT_STAFF} advanced the simulated clock by ${m} minutes.`) },
    standDown: (note: string) => { setIncident((x) => (x ? { ...x, status: 'stood-down', stoodDownAt: demoNow(), stoodDownNote: note } : x)); log(`MCI stood down by ${CURRENT_STAFF}. ${note}`) },
    reset: () => { setIncident(null); setElapsed(0); setEvents([]) },
  }), [incident, elapsed, staffEvents, log, advanceClock])

  return <MciContext.Provider value={value}>{children}</MciContext.Provider>
}
