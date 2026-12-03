import { FlaskConical } from 'lucide-react'

/** The one label used wherever a screen shows simulated data. */
export function SimulatedBadge({ label = 'Simulated demo data', title }: { label?: string; title?: string }) {
  return <span title={title} className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-lav-tint px-2.5 py-1 text-footnote font-medium text-ink-2 shadow-[inset_0_0_0_1px_var(--lav-tint)]"><FlaskConical className="size-3.5 text-plum" aria-hidden="true" />{label}</span>
}
