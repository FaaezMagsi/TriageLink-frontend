import { useCallback, useMemo, useState, type ReactNode } from 'react'
import { useLocation } from 'react-router-dom'
import { UserCheck } from 'lucide-react'
import { useAppNavigate } from '@/app/view-transition'
import { Modal, PrimaryButton, SecondaryButton, TextLink } from '@/components/ui'
import { VitalSummary } from '@/components/ml/VitalSummary'
import { PatientDataFlag } from '@/components/validation/badges'
import { isActive, useDemoData, type Encounter } from '@/data/mock'
import { ConfirmPriorityModal } from '@/features/ml/ConfirmPriorityModal'
import { useMl, useTriage } from '@/features/ml/useMl'
import { PatientPriority } from '@/features/patients/PatientPriority'
import { formatClock, formatRelative } from '@/lib/time'
import { ROUTES } from '@/app/routes'
import { PatientSheetContext } from './context'

type Mode = 'peek' | 'confirm' | null

/** One patient sheet and one priority dialog for the whole app, so every list opens them the same way. */
export function PatientSheetProvider({ children }: { children: ReactNode }) {
  const { snapshot } = useDemoData()
  const { pathname } = useLocation()
  // The id outlives the mode, so the sheet keeps its content while it slides away.
  const [state, setState] = useState<{ id: string | null; mode: Mode; path: string }>({ id: null, mode: null, path: pathname })
  // Moving to another screen closes whatever is open.
  if (state.path !== pathname) setState({ id: state.id, mode: null, path: pathname })

  const peek = useCallback((id: string) => setState((s) => ({ ...s, id, mode: 'peek' })), [])
  const confirmPriority = useCallback((id: string) => setState((s) => ({ ...s, id, mode: 'confirm' })), [])
  const close = useCallback(() => setState((s) => ({ ...s, mode: null })), [])
  const value = useMemo(() => ({ peek, confirmPriority }), [peek, confirmPriority])
  const patient = state.id ? snapshot.encounters.find((e) => e.id === state.id) : undefined

  return (
    <PatientSheetContext.Provider value={value}>
      {children}
      {patient && <Sheets e={patient} now={snapshot.now} mode={state.mode} close={close} confirmPriority={confirmPriority} />}
    </PatientSheetContext.Provider>
  )
}

function Sheets({ e, now, mode, close, confirmPriority }: { e: Encounter; now: number; mode: Mode; close: () => void; confirmPriority: (id: string) => void }) {
  const t = useTriage(e)!
  const { confirm } = useMl()
  const navigate = useAppNavigate()
  const active = isActive(e)
  const age = t.entered.age
  const go = (to: string) => { close(); navigate(to) }
  return (
    <>
      <Modal
        placement="side"
        open={mode === 'peek'}
        onClose={close}
        title={e.name}
        description={`${e.id} · ${age == null ? 'Age not recorded' : `${age} ${age === 1 ? 'year' : 'years'}`} · ${e.gender}`}
        footer={
          <>
            <SecondaryButton onClick={() => go(ROUTES.patientDetails.path.replace(':id', encodeURIComponent(e.id)))}>Open full record</SecondaryButton>
            {active && <PrimaryButton onClick={() => confirmPriority(e.id)} leftIcon={<UserCheck className="size-4" aria-hidden="true" />}>{t.decision ? 'Change priority' : t.ml.predicted ? 'Confirm priority' : 'Set priority'}</PrimaryButton>}
          </>
        }
      >
        <p className="text-headline text-ink">{e.complaint}</p>
        <div className="mt-3"><PatientPriority view={t} active={active} inline /></div>
        <div className="mt-4 border-t border-line pt-4"><VitalSummary entered={t.entered} issues={t.issues} /></div>
        {t.summary.state !== 'clean' && <div className="mt-3"><PatientDataFlag summary={t.summary} /></div>}
        <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-6 gap-y-3 border-t border-line pt-4 text-callout">
          <dt className="text-muted">Status</dt><dd className="font-medium text-ink">{e.status}</dd>
          <dt className="text-muted">Arrived</dt><dd className="num font-medium text-ink">{formatClock(e.arrivedAt)} · {formatRelative(now, e.arrivedAt)}</dd>
          <dt className="text-muted">Doctor</dt><dd className="font-medium text-ink">{e.doctor ?? 'Not assigned yet'}</dd>
          <dt className="text-muted">Room zone</dt><dd className="font-medium text-ink">{e.zone ?? 'Not in a room'}</dd>
        </dl>
        <div className="mt-3"><TextLink to={`/ml-triage/${encodeURIComponent(e.id)}`} variant="action" onClick={close}>Open ML assessment</TextLink></div>
      </Modal>
      {mode === 'confirm' && <ConfirmPriorityModal ml={t.ml} onClose={close} onConfirm={(p, n) => { confirm(e.id, p, n); close() }} />}
    </>
  )
}
