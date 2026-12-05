import { useMemo, useState } from 'react'
import { useAppNavigate } from '@/app/view-transition'
import { Info, UserPlus } from 'lucide-react'
import { Page } from '@/components/layout/PageContainer'
import { Dropdown, IconButton, PageHeader, PrimaryButton, SimulatedBadge } from '@/components/ui'
import { ROUTES } from '@/app/routes'
import { SAFETY_DISCLAIMER } from '@/lib/ml'
import {
  alerts, arrivalsSeries, byPriority, distribution, inRange, kpis, RANGES, roomMap, useDemoData,
  type PriorityFilter, type RangeKey,
} from '@/data/mock'
import { cn } from '@/lib/cn'
import { usePriorityOf } from '@/features/patients/usePriorityOf'
import { DashboardToolbar } from './DashboardToolbar'
import { KpiGrid } from './KpiGrid'
import { TriageDonut } from './TriageDonut'
import { ArrivalsChart } from './ArrivalsChart'
import { NeedsAttention } from './CriticalAlerts'
import { DataQualityCard } from './DataQualityCard'
import { qualityStats } from '@/features/verification/stats'
import { useVerification } from '@/features/verification/useVerification'
import { RoomMap } from './RoomMap'
import { RecentPatients } from './RecentPatients'
import { NextToBeSeen } from './NextToBeSeen'
import { DepartmentStatus } from './DepartmentStatus'

function AboutData() {
  return (
    <Dropdown
      kind="panel"
      align="start"
      className="w-[min(22rem,calc(100vw-2rem))] p-5"
      trigger={({ props }) => <IconButton label="About this data" variant="plain" size="sm" icon={<Info />} {...props} />}
    >
      <p className="text-callout font-semibold text-ink">About this data</p>
      <p className="mt-2 text-footnote text-muted">Everything here is simulated from the synthetic dataset. No hospital system is connected, and patients are fictional.</p>
      <p className="mt-2 text-footnote text-muted">Priority is the clinician-confirmed one, otherwise the simulated ML category. Active patients with neither are held at High until confirmed.</p>
      <p className="mt-2 text-footnote text-muted">The date range applies to arrivals, the triage mix, recent patients and data quality. Priority applies to next to be seen, needs attention, arrivals and recent patients. Rooms and department status always show the whole department right now.</p>
    </Dropdown>
  )
}

export function DashboardPage() {
  const { snapshot, ahead, refreshing, refresh } = useDemoData()
  const [range, setRange] = useState<RangeKey>('24h')
  const [priority, setPriority] = useState<PriorityFilter>('all')
  const { overrides } = useVerification()
  const navigate = useAppNavigate()
  const priorityOf = usePriorityOf()
  const long = RANGES.find((r) => r.value === range)!.long
  const rangeLabel = range === 'today' ? long : `in ${long}` // reads as "arrivals in the last 24 hours" and "arrivals today"

  const data = useMemo(() => {
    const inView = byPriority(inRange(snapshot, range), priority, priorityOf)
    return {
      kpis: kpis(snapshot, range, priorityOf),
      // The figures under the arrivals chart follow the same range and priority filter as the chart itself.
      stats: { arrived: inView.length, discharged: inView.filter((e) => e.status === 'Discharged').length, inTreatment: byPriority(snapshot.encounters.filter((e) => e.status === 'In treatment'), priority, priorityOf).length },
      donut: distribution(snapshot, range, priorityOf),
      arrivals: arrivalsSeries(snapshot, range, priority, priorityOf),
      rooms: roomMap(snapshot, priorityOf),
      alerts: alerts(snapshot, priorityOf, priority),
      rows: inView,
      quality: qualityStats(snapshot, range, overrides),
    }
  }, [snapshot, range, priority, overrides, priorityOf])

  return (
    <Page>
      <PageHeader
        title="Overview"
        description={<span className="hidden sm:inline">The emergency department right now, from simulated data.</span>}
        actions={<PrimaryButton onClick={(ev) => navigate(ROUTES.registration.path, ev.currentTarget)} leftIcon={<UserPlus className="size-5" aria-hidden="true" />}>New registration</PrimaryButton>}
        badge={
          <span className="inline-flex items-center gap-1">
            <SimulatedBadge />
            <AboutData />
          </span>
        }
      />
      <DashboardToolbar range={range} onRange={setRange} priority={priority} onPriority={setPriority} refreshing={refreshing} onRefresh={refresh} updatedAt={snapshot.now} ahead={ahead} />

      <div className={cn('flex flex-col gap-6 transition-opacity sm:gap-8', refreshing && 'opacity-60')} aria-busy={refreshing}>
        <KpiGrid kpis={data.kpis} />
        <div className="grid grid-cols-1 gap-section lg:grid-cols-12">
          <div className="flex min-w-0 flex-col gap-6 sm:gap-8 lg:col-span-7">
            <div><NextToBeSeen priority={priority} /></div>
            <div className="flex-1"><NeedsAttention summary={data.alerts} /></div>
          </div>
          <div className="flex min-w-0 flex-col gap-6 sm:gap-8 lg:col-span-5">
            <div><RoomMap zones={data.rooms} /></div>
            <div className="flex-1"><DepartmentStatus /></div>
          </div>
        </div>
        <div className="grid grid-cols-1 gap-section lg:grid-cols-12">
          <div className="lg:col-span-8"><ArrivalsChart data={data.arrivals} rangeLabel={rangeLabel} priority={priority} daily={range === '7d' || range === '30d'} stats={data.stats} /></div>
          <div className="lg:col-span-4"><TriageDonut data={data.donut.slices} none={data.donut.none} rangeLabel={rangeLabel} priority={priority} onPriority={setPriority} /></div>
        </div>
        <RecentPatients rows={data.rows} now={snapshot.now} />
        <DataQualityCard stats={data.quality} rangeLabel={rangeLabel} />
      </div>
      <p className="text-footnote text-muted">{SAFETY_DISCLAIMER} All patients and figures here are simulated.</p>
    </Page>
  )
}
