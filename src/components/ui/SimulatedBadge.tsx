import { FlaskConical } from 'lucide-react'

/** The one label used wherever a screen shows simulated data. */
export function SimulatedBadge({ label = 'Simulated demo data', title }: { label?: string; title?: string }) {
  return <span title={title} className="inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-sunken px-2.5 py-0.5 text-footnote font-medium text-ink-2"><FlaskConical className="size-3.5" aria-hidden="true" />{label}</span>
}
