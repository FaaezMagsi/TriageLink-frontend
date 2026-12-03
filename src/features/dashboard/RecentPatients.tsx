import { useMemo, useState } from 'react'
import { SearchX } from 'lucide-react'
import { Button, Card, CardHeader, EmptyState, SearchInput, StatusLabel, Table, TableWrap, TBody, TD, TH, THead, TR } from '@/components/ui'
import type { Encounter } from '@/data/mock'
import { formatClock, formatRelative } from '@/lib/time'
import { LivePriority } from '@/features/patients/PatientPriority'
import { PatientQuickView } from './PatientQuickView'

const PAGE = 8
export function RecentPatients({ rows, now }: { rows: Encounter[]; now: number }) {
  const [q, setQ] = useState('')
  const [shown, setShown] = useState(PAGE)
  const [selected, setSelected] = useState<Encounter | null>(null)
  const filtered = useMemo(() => {
    const t = q.trim().toLowerCase()
    return t ? rows.filter((e) => `${e.id} ${e.name} ${e.complaint} ${e.doctor ?? ''}`.toLowerCase().includes(t)) : rows
  }, [rows, q])
  const visible = filtered.slice(0, shown)

  return (
    <Card padding="none" className="overflow-hidden">
      <div className="flex flex-col gap-4 px-6 pb-4 pt-6 md:flex-row md:items-center md:justify-between md:px-8 md:pb-5 md:pt-8">
        <CardHeader flush title="Recent patients" description="Newest first. Select a patient for details." />
        <SearchInput value={q} onValueChange={(v) => { setQ(v); setShown(PAGE) }} placeholder="Search patients" aria-label="Search recent patients" className="md:w-72" />
      </div>
      {filtered.length === 0 ? (
        <div className="px-6 pb-8 md:px-8"><EmptyState icon={<SearchX className="size-6" />} title="No patients found" description="Try a different search, a wider date range or all priorities." action={q ? <Button variant="secondary" size="sm" onClick={() => setQ('')}>Clear search</Button> : undefined} /></div>
      ) : (
        <TableWrap className="rounded-none shadow-none">
          <Table className="min-w-[560px]">
            <caption className="sr-only">Recent patients</caption>
            <THead><TR>{['Patient', 'Chief complaint', 'Priority', 'Status', 'Arrival'].map((h) => <TH key={h} className="px-6 first:md:pl-8 last:md:pr-8">{h}</TH>)}</TR></THead>
            <TBody>
              {visible.map((e) => (
                <TR key={e.id} interactive onClick={() => setSelected(e)}>
                  <TD className="px-6 py-4 md:pl-8">
                    <button type="button" onClick={(ev) => { ev.stopPropagation(); setSelected(e) }} className="rounded-md text-left font-semibold text-ink">{e.name}</button>
                    <span className="num block text-footnote text-muted">Age {e.age}</span>
                  </TD>
                  <TD className="px-6">{e.complaint}</TD>
                  <TD className="px-6"><LivePriority e={e} /></TD>
                  <TD className="px-6"><StatusLabel status={e.status} /></TD>
                  <TD className="whitespace-nowrap px-6 md:pr-8"><span className="num block">{formatClock(e.arrivedAt)}</span><span className="block text-footnote text-muted">{formatRelative(now, e.arrivedAt)}</span></TD>
                </TR>
              ))}
            </TBody>
          </Table>
        </TableWrap>
      )}
      {filtered.length > 0 && (
        <div className="flex items-center justify-between gap-4 border-t border-line px-6 py-4 md:px-8">
          <p className="text-footnote text-muted" aria-live="polite">Showing {visible.length} of {filtered.length}</p>
          {visible.length < filtered.length && <Button variant="secondary" size="sm" onClick={() => setShown((n) => n + PAGE)}>Show more</Button>}
        </div>
      )}
      <PatientQuickView patient={selected} now={now} onClose={() => setSelected(null)} />
    </Card>
  )
}
