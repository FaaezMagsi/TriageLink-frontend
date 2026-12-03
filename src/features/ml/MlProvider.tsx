import { useCallback, useMemo, useState, type ReactNode } from 'react'
import { demoNow } from '@/data/mock/demo-clock'
import { CURRENT_STAFF } from '@/data/mock/issues'
import type { MlAction, MlEvent, MlOverride, MlOverrides } from '@/lib/ml'
import type { Severity } from '@/types/triage'
import { MlContext } from './ml-context'

/** Keeps clinician actions in memory so the demo workflow works. There is no backend: a reload resets everything. */
export function MlProvider({ children }: { children: ReactNode }) {
  const [overrides, setOverrides] = useState<MlOverrides>({})
  const [actions, setActions] = useState(0)

  const apply = useCallback((id: string, action: MlAction, change: (o: MlOverride, at: number) => Partial<MlOverride>, extra: Partial<MlEvent> = {}) => {
    const at = demoNow()
    const event: MlEvent = { id: `${id}:${action}:${at}`, at, staff: CURRENT_STAFF, action, ...extra }
    setOverrides((all) => {
      const cur: MlOverride = all[id] ?? { events: [] }
      return { ...all, [id]: { ...cur, ...change(cur, at), events: [...cur.events, event] } }
    })
    setActions((n) => n + 1)
  }, [])

  const value = useMemo(() => ({
    overrides, actions, staff: CURRENT_STAFF,
    run: (id: string) => apply(id, 'run', (_o, at) => ({ ranAt: at }), { note: 'Simulated assessment run.' }),
    retry: (id: string) => apply(id, 'retry', (_o, at) => ({ ranAt: at, retried: true }), { note: 'Service retried (simulated).' }),
    confirm: (id: string, priority: Severity, note?: string) => apply(id, 'confirm', (_o, at) => ({ decision: { priority, by: CURRENT_STAFF, at, note } }), { priority, note }),
    reassess: (id: string, note: string) => apply(id, 'reassess', (_o, at) => ({ reassessAt: at }), { note }),
  }), [overrides, actions, apply])

  return <MlContext.Provider value={value}>{children}</MlContext.Provider>
}
