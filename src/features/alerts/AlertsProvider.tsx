import { useCallback, useMemo, useState, type ReactNode } from 'react'
import { CURRENT_STAFF } from '@/data/mock/issues'
import type { AlertEvent, AlertOverrides, AlertStatus } from '@/data/mock/alerts-center'
import { haptic } from '@/lib/haptics'
import { AlertsContext } from './alerts-context'

/** Staff actions on alerts, kept in memory for the demo. A reload resets them. */
export function AlertsProvider({ children }: { children: ReactNode }) {
  const [overrides, setOverrides] = useState<AlertOverrides>({})
  const [actions, setActions] = useState(0)
  const apply = useCallback((id: string, status: AlertStatus, action: AlertEvent['action'], note?: string) => {
    haptic('success')
    const at = Date.now()
    const ev: AlertEvent = { id: `${id}:${action}:${at}`, at, staff: CURRENT_STAFF, action, note }
    setOverrides((o) => ({ ...o, [id]: { status, events: [...(o[id]?.events ?? []), ev] } }))
    setActions((n) => n + 1)
  }, [])
  const value = useMemo(() => ({ overrides, actions, acknowledge: (id: string) => apply(id, 'acknowledged', 'acknowledged'), resolve: (id: string, note: string) => apply(id, 'resolved', 'resolved', note) }), [overrides, actions, apply])
  return <AlertsContext.Provider value={value}>{children}</AlertsContext.Provider>
}
