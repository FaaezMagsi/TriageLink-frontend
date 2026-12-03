import { Activity, UserPlus, Siren, ShieldCheck, Table2, Sun, Moon } from 'lucide-react'

const NAV = [
  { id: 'dashboard', label: 'Live dashboard', icon: Activity },
  { id: 'intake', label: 'New patient', icon: UserPlus },
]
const NEXT = [
  { label: 'Mass casualty mode', icon: Siren },
  { label: 'Data quality', icon: ShieldCheck },
  { label: 'Dataset explorer', icon: Table2 },
]

export default function Sidebar({ page, setPage, dark, setDark }) {
  return (
    <aside className="flex w-full shrink-0 flex-row items-center gap-2 border-b border-line bg-surface px-3 py-2 md:h-full md:w-60 md:flex-col md:items-stretch md:gap-0 md:border-r md:border-b-0 md:px-4 md:py-6">
      <div className="flex items-center gap-2.5 px-2 md:mb-8">
        <svg viewBox="0 0 32 32" className="size-8" aria-hidden="true">
          <rect width="32" height="32" rx="9" fill="var(--brand)" />
          <path d="M5 17h5l3-7 5 13 3-8 2 2h4" fill="none" stroke="var(--brand-ink)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <div className="hidden leading-tight sm:block">
          <div className="font-display text-lg font-bold tracking-tight">TriageLink</div>
          <div className="text-xs text-muted">ED decision support</div>
        </div>
      </div>

      <nav className="flex flex-1 flex-row gap-1 md:flex-col" aria-label="Main">
        {NAV.map(({ id, label, icon: Icon }) => (
          <button key={id} onClick={() => setPage(id)} aria-current={page === id ? 'page' : undefined}
            className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${page === id ? 'bg-brand-soft text-brand' : 'text-muted hover:bg-sunken hover:text-ink'}`}>
            <Icon className="size-[18px]" /> <span className="hidden sm:inline">{label}</span>
          </button>
        ))}
        <div className="mt-6 hidden px-3 pb-1 text-xs font-medium text-muted md:block">Coming next</div>
        {NEXT.map(({ label, icon: Icon }) => (
          <div key={label} className="hidden items-center gap-3 rounded-xl px-3 py-2 text-sm text-muted/60 md:flex" title="Not built yet">
            <Icon className="size-[18px]" /> {label}
          </div>
        ))}
      </nav>

      <div className="flex items-center gap-2 md:flex-col md:items-stretch">
        <button onClick={() => setDark(!dark)} aria-label={dark ? 'Switch to light theme' : 'Switch to dark theme'}
          className="flex items-center justify-center gap-2 rounded-xl border border-line px-3 py-2 text-sm text-muted transition-colors hover:text-ink">
          {dark ? <Sun className="size-4" /> : <Moon className="size-4" />}
          <span className="hidden md:inline">{dark ? 'Light theme' : 'Dark theme'}</span>
        </button>
        <p className="hidden rounded-xl bg-sunken p-3 text-xs leading-relaxed text-muted md:block">
          Synthetic data and a demo scoring rule. Not clinically validated.
        </p>
      </div>
    </aside>
  )
}
