import { useCallback, useMemo, useState, type ReactNode } from 'react'
import { demoNow } from '@/data/mock/demo-clock'
import { CURRENT_STAFF } from '@/data/mock/issues'
import type { AlertEvent, AlertOverrides, AlertStatus, CenterAlert } from '@/data/mock/alerts-center'
import { haptic } from '@/lib/haptics'
import { AlertsContext } from './alerts-context'

/** Staff actions on alerts, kept in memory for the demo. A reload resets them. */
export function AlertsProvider({ children }: { children: ReactNode }) {
  const [overrides, setOverrides] = useState<AlertOverrides>({})
  const [actions, setActions] = useState(0)
  const apply = useCallback((alert: CenterAlert, status: AlertStatus, action: AlertEvent['action'], note?: string) => {
    haptic('success')
    const { id } = alert
    const at = demoNow()
    const ev: AlertEvent = { id: `${id}:${action}:${at}`, at, staff: CURRENT_STAFF, action, note }
    setOverrides((o) => ({ ...o, [id]: { status, seededAck: o[id]?.seededAck ?? alert.status === 'acknowledged', events: [...(o[id]?.events ?? []), ev] } }))
    setActions((n) => n + 1)
  }, [])
  const undoAcknowledge = useCallback((alert: CenterAlert) => {
    setOverrides((o) => {
      if (o[alert.id]?.status !== 'acknowledged') return o
      const next = { ...o }
      delete next[alert.id]
      return next
    })
    setActions((n) => Math.max(0, n - 1))
  }, [])
  const value = useMemo(() => ({ overrides, actions, acknowledge: (a: CenterAlert) => apply(a, 'acknowledged', 'acknowledged'), resolve: (a: CenterAlert, note: string) => apply(a, 'resolved', 'resolved', note), undoAcknowledge }), [overrides, actions, apply, undoAcknowledge])
  return <AlertsContext.Provider value={value}>{children}</AlertsContext.Provider>
}
