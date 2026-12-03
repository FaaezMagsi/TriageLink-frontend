import { useNavigate } from 'react-router-dom'
import { Modal, PrimaryButton, SecondaryButton } from '@/components/ui'
import { LivePriority } from '@/features/patients/PatientPriority'
import type { Encounter } from '@/data/mock'
import { formatClock, formatRelative } from '@/lib/time'
import { ROUTES } from '@/app/routes'

export function PatientQuickView({ patient, now, onClose }: { patient: Encounter | null; now: number; onClose: () => void }) {
  const navigate = useNavigate()
  const p = patient
  return (
    <Modal
      placement="side"
      open={!!p}
      onClose={onClose}
      title={p?.name ?? ''}
      description={p ? `${p.id} · ${p.age} years · ${p.gender}` : undefined}
      footer={p && (
        <>
          <SecondaryButton onClick={onClose}>Close</SecondaryButton>
          <PrimaryButton onClick={() => { onClose(); navigate(ROUTES.patientDetails.path.replace(":id", p.id)) }}>Open full record</PrimaryButton>
        </>
      )}
    >
      {p && (
        <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-3 text-callout">
          <dt className="text-muted">Priority</dt><dd><LivePriority e={p} inline /></dd>
          <dt className="text-muted">Status</dt><dd className="font-medium text-ink">{p.status}</dd>
          <dt className="text-muted">Complaint</dt><dd className="font-medium text-ink">{p.complaint}</dd>
          <dt className="text-muted">Arrived</dt><dd className="num font-medium text-ink">{formatClock(p.arrivedAt)} · {formatRelative(now, p.arrivedAt)}</dd>
          <dt className="text-muted">Doctor</dt><dd className="font-medium text-ink">{p.doctor ?? 'Not assigned yet'}</dd>
          <dt className="text-muted">Room zone</dt><dd className="font-medium text-ink">{p.zone ?? 'Not in a room'}</dd>
          {p.flag && (<><dt className="text-muted">Unusual vital sign</dt><dd className="font-medium text-ink">{p.flag}</dd></>)}
        </dl>
      )}
    </Modal>
  )
}
