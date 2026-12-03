import type { Encounter, PatientStatus } from '@/data/mock'
import { PRIORITY_RANK } from '@/lib/severity'
import { ML_STATE_META, type MlState, type TriageView } from '@/lib/ml'
import type { Entered } from '@/lib/validation'
import type { PatientIssue, PatientSummary } from '@/lib/verification'
import type { Severity } from '@/types/triage'

export interface QueueRow extends TriageView { e: Encounter; issues: PatientIssue[]; summary: PatientSummary; entered: Entered }

export type QueueSort = 'urgency' | 'wait' | 'arrival' | 'name' | 'age'
export const QUEUE_SORTS: { value: QueueSort; label: string }[] = [
  { value: 'urgency', label: 'Most urgent first' }, { value: 'wait', label: 'Longest wait' }, { value: 'arrival', label: 'Newest arrival' },
  { value: 'name', label: 'Name A to Z' }, { value: 'age', label: 'Age, oldest' },
]
export const QUEUE_STATUSES: PatientStatus[] = ['Waiting', 'In assessment', 'In treatment', 'Observation']
export const QUEUE_ML_STATES = Object.keys(ML_STATE_META) as MlState[]

/** The priority a nurse should act on: the clinician's, else the ML category, else nothing yet. */
export const effectivePriority = (r: { decision: TriageView['decision']; ml: TriageView['ml'] }): Severity | null => r.decision?.priority ?? r.ml.predicted

/** Patients with no usable priority yet are held at this level until a clinician confirms, so they are never pushed to the bottom. */
export const HELD_PRIORITY: Severity = 'High'

/** Where a patient sits in the queue. Ordering and the priority filter both use this, so they cannot disagree. */
export const queuePriority = (r: { decision: TriageView['decision']; ml: TriageView['ml'] }): Severity => effectivePriority(r) ?? HELD_PRIORITY

const urgencyRank = (r: QueueRow) => PRIORITY_RANK[queuePriority(r)]

export const QUEUE_VIEWS = ['all', 'unconfirmed', 'held', 'confirmed'] as const
export type QueueView = (typeof QUEUE_VIEWS)[number]

/** One rule for each summary figure, so its number and the list it opens always match. */
export function inView(r: { decision: TriageView['decision']; ml: TriageView['ml'] }, view: QueueView) {
  if (view === 'unconfirmed') return !r.decision
  if (view === 'held') return !effectivePriority(r)
  if (view === 'confirmed') return !!r.decision
  return true
}

export interface QueueQuery { view: QueueView; q: string; priorities: Severity[]; status: PatientStatus | 'all'; ml: MlState | 'all'; sort: QueueSort; page: number; size: number }

export function queryQueue(rows: QueueRow[], q: QueueQuery, now: number) {
  const term = q.q.trim().toLowerCase()
  let list = rows.filter((r) => {
    if (!inView(r, q.view)) return false
    if (q.status !== 'all' && r.e.status !== q.status) return false
    if (q.ml !== 'all' && r.ml.state !== q.ml) return false
    if (q.priorities.length > 0 && !q.priorities.includes(queuePriority(r))) return false
    if (term && !`${r.e.id} ${r.e.name} ${r.e.complaint} ${r.e.doctor ?? ''}`.toLowerCase().includes(term)) return false
    return true
  })
  const wait = (r: QueueRow) => now - r.e.arrivedAt
  list = [...list].sort((a, b) => {
    switch (q.sort) {
      case 'wait': return wait(b) - wait(a)
      case 'arrival': return b.e.arrivedAt - a.e.arrivedAt
      case 'name': return a.e.name.localeCompare(b.e.name)
      case 'age': return b.e.age - a.e.age
      default: return urgencyRank(a) - urgencyRank(b) || a.e.arrivedAt - b.e.arrivedAt
    }
  })
  const pages = Math.max(1, Math.ceil(list.length / q.size))
  const page = Math.min(Math.max(1, q.page), pages)
  return { rows: list.slice((page - 1) * q.size, page * q.size), total: list.length, pages, page }
}
