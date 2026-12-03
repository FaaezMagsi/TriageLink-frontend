import { useMemo } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { ArrowLeft, UserRoundX } from 'lucide-react'
import { Page } from '@/components/layout/PageContainer'
import { Button, Card, EmptyState, StatusLabel, TabPanel, Tabs, type TabItem, LinkButton } from '@/components/ui'
import { buildRecord, findEncounter, useDemoData } from '@/data/mock'
import { isActive } from '@/data/mock/selectors'
import { useTriage } from '@/features/ml/useMl'
import { PatientPriority } from './PatientPriority'
import { ROUTES } from '@/app/routes'
import { formatClock, formatDay } from '@/lib/time'
import { OverviewTab } from './details/OverviewTab'
import { MlAssessmentView } from '@/features/ml/MlAssessmentView'
import { usePatientIssues } from '@/features/verification/useVerification'
import { PatientValidationBanner } from '@/components/validation/notices'
import { PatientDataFlag } from '@/components/validation/badges'
import { currentValue, issueByField } from '@/lib/verification'
import { DataQualityTab, InitialAssessmentTab } from './details/AssessmentTabs'
import { ClinicalNotesTab, PostAssessmentTab, TimelineTab } from './details/OtherTabs'

const TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'initial', label: 'Initial Assessment' },
  { id: 'quality', label: 'Data Quality' },
  { id: 'ml', label: 'ML Assessment' },
  { id: 'notes', label: 'Clinical Notes' },
  { id: 'timeline', label: 'Timeline' },
  { id: 'post', label: 'Post Assessment' },
] as const satisfies readonly TabItem<string>[]
type TabId = (typeof TABS)[number]['id']

export function PatientDetailsPage() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const { snapshot } = useDemoData()
  const [params, setParams] = useSearchParams()
  const tab: TabId = TABS.find((t) => t.id === params.get('tab'))?.id ?? 'overview'

  const encounter = useMemo(() => findEncounter(snapshot, decodeURIComponent(id)), [snapshot, id])
  const record = useMemo(() => (encounter ? buildRecord(encounter) : null), [encounter])
  const { issues, summary } = usePatientIssues(encounter)
  const triage = useTriage(encounter)

  if (!encounter || !record) {
    return (
      <Page narrow>
        <h1 className="sr-only">Patient record</h1>
        <Card><EmptyState icon={<UserRoundX className="size-6" aria-hidden="true" />} title="Patient not found" description={`No demo patient has the ID "${decodeURIComponent(id)}". It may have been mistyped.`} action={<Button variant="secondary" onClick={() => navigate(ROUTES.patients.path)}>Back to patients</Button>} /></Card>
      </Page>
    )
  }

  const e = encounter
  const ageIssue = issueByField(issues).Age_Years
  const age = ageIssue ? currentValue(ageIssue) : e.age
  const initials = `${record.firstName[0] ?? ''}${record.lastName[0] ?? ''}`
  const setTab = (t: TabId) => { const next = new URLSearchParams(params); if (t === 'overview') next.delete('tab'); else next.set('tab', t); setParams(next, { replace: true }) }

  return (
    <Page>
      <div>
        <Link to={ROUTES.patients.path} className="inline-flex items-center gap-2 rounded-md py-1 pointer-coarse:min-h-11 text-callout font-semibold text-muted hover:text-ink"><ArrowLeft className="size-4" aria-hidden="true" />Patients</Link>
        <header className="material-card mt-4 flex flex-wrap items-center justify-between gap-6 rounded-xl p-card">
          <div className="flex min-w-0 items-center gap-5">
            <span className="grid size-16 shrink-0 place-items-center rounded-full bg-plum-tint text-title3 text-plum" aria-hidden="true">{initials}</span>
            <div className="min-w-0">
              <h1 data-hero-target="name" className="w-fit max-w-full break-words text-title1 text-ink md:text-largetitle">{e.name}</h1>
              <p className="num mt-1 text-callout text-muted">{e.id} · {age == null ? 'Age not recorded' : `${age} ${age === 1 ? 'year' : 'years'}`}{ageIssue && ageIssue.status !== 'corrected' && ' (unverified)'} · {e.gender === 'Male' || e.gender === 'Female' ? e.gender : 'Gender not recorded'} · arrived {formatDay(e.arrivedAt)}, {formatClock(e.arrivedAt)}</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
            <PatientPriority view={triage!} active={isActive(e)} size="lg" hero="target" />
            <StatusLabel status={e.status} className="text-headline" />
            <PatientDataFlag summary={summary} />
            <LinkButton to={`/ml-triage/${encodeURIComponent(e.id)}`} variant="ghost" size="sm">ML assessment</LinkButton>
            <span className="text-callout text-muted">{e.doctor ?? 'No doctor assigned'}</span>
          </div>
        </header>
        <p className="mt-3 text-footnote text-muted">Fictional demonstration record. Simulated data, not a real patient.</p>
      </div>
      <PatientValidationBanner summary={summary} to={`${ROUTES.patients.path}/${encodeURIComponent(e.id)}?tab=quality`} />

      <div className="flex flex-col gap-section">
        <Tabs tabs={TABS.map((t) => (t.id === 'quality' && summary.open > 0 ? { ...t, label: `Data Quality (${summary.open})` } : t))} value={tab} onChange={setTab} label="Patient record sections" idBase="patient" />
        <TabPanel idBase="patient" id="overview" active={tab === 'overview'}><OverviewTab r={record} now={snapshot.now} issues={issues} view={triage!} /></TabPanel>
        <TabPanel idBase="patient" id="initial" active={tab === 'initial'}><InitialAssessmentTab r={record} issues={issues} /></TabPanel>
        <TabPanel idBase="patient" id="quality" active={tab === 'quality'}><DataQualityTab issues={issues} /></TabPanel>
        <TabPanel idBase="patient" id="ml" active={tab === 'ml'}><MlAssessmentView r={record} /></TabPanel>
        <TabPanel idBase="patient" id="notes" active={tab === 'notes'}><ClinicalNotesTab r={record} /></TabPanel>
        <TabPanel idBase="patient" id="timeline" active={tab === 'timeline'}><TimelineTab r={record} /></TabPanel>
        <TabPanel idBase="patient" id="post" active={tab === 'post'}><PostAssessmentTab r={record} /></TabPanel>
      </div>
    </Page>
  )
}
