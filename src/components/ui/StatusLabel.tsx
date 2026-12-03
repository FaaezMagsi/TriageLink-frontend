import { CircleCheck, ClipboardList, Clock3, Eye, Stethoscope, type LucideIcon } from 'lucide-react'
import type { PatientStatus } from '@/data/mock'
import { cn } from '@/lib/cn'

const MAP: Record<PatientStatus, { Icon: LucideIcon; tone: string; text: string }> = {
  Waiting: { Icon: Clock3, tone: 'text-faint', text: 'text-ink-2' },
  'In assessment': { Icon: ClipboardList, tone: 'text-accent', text: 'text-ink' },
  'In treatment': { Icon: Stethoscope, tone: 'text-accent', text: 'text-ink' },
  Observation: { Icon: Eye, tone: 'text-faint', text: 'text-ink-2' },
  Discharged: { Icon: CircleCheck, tone: 'text-faint', text: 'text-muted' },
}

/** Patient status: a small icon and plain text. Not a clinical priority. */
export function StatusLabel({ status, className }: { status: PatientStatus; className?: string }) {
  const { Icon, tone, text } = MAP[status]
  return <span className={cn('inline-flex items-center gap-2 whitespace-nowrap text-callout font-medium', text, className)}><Icon className={cn('size-4', tone)} aria-hidden="true" />{status}</span>
}
