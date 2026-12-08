import { usePatientSheet } from '@/features/patients/quick-view/context'
import { useRevealOnce } from '@/hooks/useRevealOnce'
import { Info } from 'lucide-react'
import { Card, CardHeader, Dropdown, IconButton, SeverityMark } from '@/components/ui'
import type { roomMap } from '@/data/mock'
import { useTriageResolver } from '@/features/ml/useMl'
import { listPriority, priorityWords } from '@/features/patients/list-priority'
import { SEVERITIES } from '@/types/triage'
import { cn } from '@/lib/cn'

type Zones = ReturnType<typeof roomMap>

/** Unlit bars on the dark room tile. */
const UNLIT = 'bg-white/20'

/** Rows of equal-sized tiles, so every zone lines up: up to six in a row, otherwise two even rows (ten rooms are 5 + 5). */
const columns = (total: number) => (total <= 6 ? total : Math.ceil(total / 2))

/** What the tiles mean, behind a button so it does not take room on the board. */
function RoomKey() {
  return (
    <Dropdown kind="panel" className="w-[min(18rem,calc(100vw-2rem))] p-5" trigger={({ props }) => <IconButton label="What the room marks mean" variant="plain" size="sm" icon={<Info />} {...props} />}>
      <p className="text-callout font-semibold text-ink">Room marks</p>
      <ul className="mt-3 flex flex-col gap-2 text-footnote text-muted">
        {SEVERITIES.map((s) => <li key={s} className="flex items-center gap-2"><span className="grid size-6 place-items-center rounded-md bg-[var(--room-tile)]"><SeverityMark level={s} size="sm" unlit={UNLIT} /></span>{s}</li>)}
        <li className="flex items-center gap-2"><span className="size-6 rounded-md border-2 border-dashed border-faint" aria-hidden="true" />Free</li>
      </ul>
      <p className="mt-3 text-footnote text-muted">Marks show the confirmed priority, otherwise the simulated ML category. With neither, the patient is held at High.</p>
    </Dropdown>
  )
}

/** Every room as one tile. Filled tiles are occupied and show the patient's priority. A thin bar shows how full each zone is. */
export function RoomMap({ zones }: { zones: Zones }) {
  const { peek } = usePatientSheet()
  const { ref, className } = useRevealOnce('rooms')
  const resolve = useTriageResolver()
  const occupied = zones.reduce((a, z) => a + z.occupied, 0)
  const total = zones.reduce((a, z) => a + z.total, 0)
  return (
    <Card id="rooms" className="h-full scroll-mt-28">
      <div className="flex items-start justify-between gap-3">
        <CardHeader title="Rooms" description={`${occupied} of ${total} in use right now.`} />
        <RoomKey />
      </div>
      <div ref={ref} className={cn('flex flex-col gap-7', className)}>
        {zones.map((z) => {
          const pct = z.total ? Math.round((z.occupied / z.total) * 100) : 0
          return (
            <div key={z.zone}>
              <div className="mb-2 flex items-baseline justify-between">
                <h3 className="text-callout font-semibold text-ink">{z.zone}</h3>
                <span className="num text-footnote text-muted">{z.occupied}/{z.total}{pct >= 100 && <strong className="font-semibold text-ink"> · full</strong>}</span>
              </div>
              <div className="mb-3.5 h-1 overflow-hidden rounded-full bg-sunken" aria-hidden="true">
                <div className="draw-bar h-full rounded-full bg-ink-2 transition-[width] duration-700 ease-[var(--ease-ios)]" style={{ width: `${pct}%` }} />
              </div>
              <ul className="grid gap-1.5 [--room:2rem] pointer-coarse:[--room:2.75rem] sm:gap-2.5" style={{ gridTemplateColumns: `repeat(${columns(z.total)}, minmax(0, var(--room)))` }}>
                {z.slots.map((e, i) => {
                  const view = e && resolve(e)
                  return (
                  <li key={i}>
                    {e && view ? (
                      <button
                        type="button"
                        aria-label={`${z.zone} room ${i + 1}: ${e.name}, ${priorityWords(view, e)}`}
                        title={`${e.name} · ${priorityWords(view, e)}`}
                        onClick={() => peek(e.id)}
                        className="grid aspect-square w-full place-items-center rounded-xl bg-[var(--room-tile)] transition-transform hover:scale-110"
                      >
                        <SeverityMark level={listPriority(view, e)!} size="sm" unlit={UNLIT} />
                      </button>
                    ) : (
                      <span role="img" aria-label={`${z.zone} room ${i + 1}: free`} className="block aspect-square w-full rounded-xl border-2 border-dashed border-faint" />
                    )}
                  </li>
                  )
                })}
              </ul>
            </div>
          )
        })}
      </div>
    </Card>
  )
}
