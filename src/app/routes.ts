import {
  BellRing, BrainCircuit, ChartColumn, LayoutDashboard, ListOrdered, LogIn, Palette,
  Settings, ShieldCheck, Siren, UserPlus, UserRound, Users, type LucideIcon,
} from 'lucide-react'

export interface RouteMeta {
  path: string
  title: string
  description: string
  Icon: LucideIcon
  /** Sidebar group, if it appears in the sidebar. */
  group?: 'Command' | 'Clinical' | 'Insights' | 'System'
}

/** One place that describes every screen: used by the router, sidebar, breadcrumbs and page titles. */
export const ROUTES = {
  login: { path: '/login', title: 'Sign in', description: 'Secure access for authorised emergency department staff.', Icon: LogIn },
  overview: { path: '/', title: 'Overview', description: 'The department right now: who needs attention, flow and rooms.', Icon: LayoutDashboard, group: 'Command' },
  patients: { path: '/patients', title: 'Patients', description: 'Find and open any patient record.', Icon: Users, group: 'Clinical' },
  registration: { path: '/patients/new', title: 'New Registration', description: 'Digital intake with built-in data-quality checks.', Icon: UserPlus, group: 'Clinical' },
  patientDetails: { path: '/patients/:id', title: 'Patient Details', description: 'Everything known about one patient.', Icon: UserRound },
  triageQueue: { path: '/triage-queue', title: 'Triage Queue', description: 'Waiting patients ordered by priority and wait.', Icon: ListOrdered, group: 'Clinical' },
  alerts: { path: '/alerts', title: 'Critical Alerts', description: 'Alerts that need review, with history.', Icon: BellRing, group: 'Clinical' },
  mci: { path: '/mci', title: 'MCI Management', description: 'Authorised activation and incident command view.', Icon: Siren, group: 'Clinical' },
  analytics: { path: '/analytics', title: 'Analytics & Reports', description: 'Registrations, waiting times, priority mix and data quality.', Icon: ChartColumn, group: 'Insights' },
  dataQuality: { path: '/data-quality', title: 'Data Quality', description: 'Missing, invalid and suspicious values, and who verified them.', Icon: ShieldCheck, group: 'Clinical' },
  mlTriage: { path: '/ml-triage', title: 'ML Triage', description: 'Suggested priority with reasons, for clinician review.', Icon: BrainCircuit },
  settings: { path: '/settings', title: 'Settings', description: 'Profile, appearance and notification preferences.', Icon: Settings, group: 'System' },
  designSystem: { path: '/design-system', title: 'Design System', description: 'Tokens and base components.', Icon: Palette },
} satisfies Record<string, RouteMeta>

export type RouteKey = keyof typeof ROUTES

const ORDER: RouteKey[] = ['overview', 'patients', 'registration', 'triageQueue', 'dataQuality', 'alerts', 'mci', 'analytics', 'settings']
export const NAV_GROUPS: { label: string; items: RouteMeta[] }[] = (['Command', 'Clinical', 'Insights', 'System'] as const)
  .map((label) => ({ label, items: ORDER.map((k) => ROUTES[k] as RouteMeta).filter((r) => r.group === label) }))

/** Patients stays active on a patient record, but not on the registration screen. */
export function isNavActive(path: string, pathname: string): boolean {
  if (path === '/') return pathname === '/'
  if (path === '/triage-queue') return pathname === path || pathname.startsWith('/ml-triage/')
  if (path === '/patients') return pathname === '/patients' || (pathname.startsWith('/patients/') && pathname !== '/patients/new')
  return pathname === path || pathname.startsWith(`${path}/`)
}

export interface Crumb { label: string; to?: string }

/** `section` is the sidebar group a top-level screen belongs to, shown as the first breadcrumb. */
export function getCrumbs(pathname: string): { title: string; crumbs: Crumb[]; section?: string } {
  if (pathname.startsWith('/patients/') && pathname !== '/patients/new') {
    const id = decodeURIComponent(pathname.split('/')[2] ?? '')
    return { title: id, crumbs: [{ label: 'Patients', to: '/patients' }, { label: id }] }
  }
  if (pathname.startsWith('/ml-triage/')) {
    const id = decodeURIComponent(pathname.split('/')[2] ?? '')
    return { title: 'ML assessment', crumbs: [{ label: 'Triage Queue', to: '/triage-queue' }, { label: id }] }
  }
  if (pathname === '/patients/new') return { title: ROUTES.registration.title, crumbs: [{ label: 'Patients', to: '/patients' }, { label: 'New Registration' }] }
  const hit = (Object.values(ROUTES) as RouteMeta[]).find((r) => r.path === pathname)
  return hit ? { title: hit.title, crumbs: [{ label: hit.title }], section: hit.group } : { title: 'Page not found', crumbs: [{ label: 'Not found' }] }
}
