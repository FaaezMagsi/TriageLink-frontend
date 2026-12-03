import { useCallback, useMemo, useState, type ReactNode } from 'react'
import { CURRENT_STAFF } from '@/data/mock/issues'
import { haptic } from '@/lib/haptics'
import type { Incident, LogEntry } from '@/data/mock/mci-sim'
import { MciContext, type ActivationInput } from './mci-context'

/** Holds the demo incident in memory. MCI is only ever activated by a person completing the activation steps. */
export function MciProvider({ children }: { children: ReactNode }) {
  const [incident, setIncident] = useState<Incident | null>(null)
  const [elapsed, setElapsed] = useState(0)
  const [staffEvents, setEvents] = useState<LogEntry[]>([])

  const log = useCallback((text: string) => setEvents((l) => [...l, { id: `s${Date.now()}-${l.length}`, at: Date.now(), text, source: 'staff' }]), [])

  const value = useMemo(() => ({
    incident, elapsed, staffEvents,
    activate: (i: ActivationInput) => { haptic('alert'); setElapsed(0); setEvents([]); setIncident({ ...i, activatedAt: Date.now(), status: 'active', stoodDownAt: null, stoodDownNote: null }) },
    advance: (m: number) => { setElapsed((e) => Math.min(120, e + m)); log(`${CURRENT_STAFF} advanced the simulated clock by ${m} minutes.`) },
    standDown: (note: string) => { setIncident((x) => (x ? { ...x, status: 'stood-down', stoodDownAt: Date.now(), stoodDownNote: note } : x)); log(`MCI stood down by ${CURRENT_STAFF}. ${note}`) },
    reset: () => { setIncident(null); setElapsed(0); setEvents([]) },
  }), [incident, elapsed, staffEvents, log])

  return <MciContext.Provider value={value}>{children}</MciContext.Provider>
}
