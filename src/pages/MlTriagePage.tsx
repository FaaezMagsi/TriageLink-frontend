import { useMemo } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, UserRoundX } from 'lucide-react'
import { Page } from '@/components/layout/PageContainer'
import { Button, Card, EmptyState, PageHeader, SimulatedBadge } from '@/components/ui'
import { buildRecord, findEncounter, useDemoData } from '@/data/mock'
import { MlAssessmentView } from '@/features/ml/MlAssessmentView'
import { ROUTES } from '@/app/routes'

export function MlTriagePage() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const { snapshot } = useDemoData()
  const e = useMemo(() => findEncounter(snapshot, decodeURIComponent(id)), [snapshot, id])
  const r = useMemo(() => (e ? buildRecord(e) : null), [e])
  if (!e || !r) return <Page narrow><h1 className="sr-only">Patient record</h1><Card><EmptyState icon={<UserRoundX className="size-6" aria-hidden="true" />} title="Patient not found" description={`No demo patient has the ID "${decodeURIComponent(id)}".`} action={<Button variant="secondary" onClick={() => navigate(ROUTES.triageQueue.path)}>Back to triage queue</Button>} /></Card></Page>
  return (
    <Page>
      <div>
        <Link to={ROUTES.triageQueue.path} className="inline-flex items-center gap-2 rounded-md py-1 pointer-coarse:min-h-11 text-callout font-semibold text-muted hover:text-ink"><ArrowLeft className="size-4" aria-hidden="true" />Triage queue</Link>
        <div className="mt-3"><PageHeader title="ML assessment" description={<><span data-hero-target="name" className="inline-block font-semibold text-ink">{e.name}</span> · {e.id}. Decision support for the clinician, not a decision.</>} badge={<SimulatedBadge label="Simulated" />} /></div>
      </div>
      <MlAssessmentView r={r} showPatient />
    </Page>
  )
}
