import { SEVERITIES, type Severity } from '@/types/triage'
import { SegmentedControl } from './SegmentedControl'

const OPTIONS = ['All', 'Critical', 'High', 'Moderate', 'Low'] as const
type Option = (typeof OPTIONS)[number]

/** The one filter that stays on the page. If several priorities were chosen in the sheet, no segment is lit. */
export function PrioritySegment({ selected, onChange }: { selected: Severity[]; onChange: (next: Severity[]) => void }) {
  const value = selected.length === 0 ? 'All' : selected.length === 1 ? (SEVERITIES.find((s) => s === selected[0]) as Option) : ('' as Option)
  return (
    <SegmentedControl
      label="Priority"
      options={OPTIONS}
      flat
      value={value}
      onChange={(v) => onChange(v === 'All' ? [] : [v as Severity])}
      className="w-full sm:w-[30rem] [&>button]:px-1 [&>button]:text-footnote sm:[&>button]:px-3 sm:[&>button]:text-callout"
    />
  )
}
