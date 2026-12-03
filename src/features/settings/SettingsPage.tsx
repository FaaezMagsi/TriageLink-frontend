import { useState, type ReactNode } from 'react'
import { Check, Moon, Monitor, Sun, type LucideIcon } from 'lucide-react'
import { Page } from '@/components/layout/PageContainer'
import { Avatar, PageHeader, SimulatedBadge, StatusBadge, Switch } from '@/components/ui'
import { DEMO_USER } from '@/data/demo'
import { MODEL_INFO } from '@/lib/ml'
import { useTheme } from '@/providers/useTheme'
import type { ThemePreference } from '@/providers/theme-context'

const THEMES: { value: ThemePreference; label: string; Icon: LucideIcon }[] = [{ value: 'light', label: 'Light', Icon: Sun }, { value: 'dark', label: 'Dark', Icon: Moon }, { value: 'system', label: 'System', Icon: Monitor }]
const NOTES = [
  { key: 'critical', label: 'Critical priority patients', hint: 'Tell me when a new Critical patient is registered.' },
  { key: 'review', label: 'Urgent clinician review', hint: 'Tell me when a case is flagged for urgent review.' },
  { key: 'quality', label: 'Data-quality checks', hint: 'Tell me when a value needs verification.' },
] as const

const ABOUT: [string, string][] = [
  ['Patient data', 'Fictional, generated from a synthetic dataset. Not connected to any hospital system.'],
  ['ML triage', `${MODEL_INFO.version}. No trained model is connected. Not clinically validated.`],
  ['Updates', 'The clock advances in the browser. There is no live feed.'],
  ['Staff actions', 'Kept in memory and cleared when the page is reloaded.'],
]

/** A titled section: small heading above the group, explanation below it. */
function Group({ title, note, action, children }: { title: string; note?: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section aria-label={title}>
      <div className="mb-2 flex items-center justify-between gap-3 px-4"><h2 className="text-footnote font-semibold text-muted">{title}</h2>{action}</div>
      {children}
      {note && <p className="mt-2 px-4 text-footnote text-muted">{note}</p>}
    </section>
  )
}

export function SettingsPage() {
  const { preference, setPreference, resolved } = useTheme()
  const [prefs, setPrefs] = useState<Record<string, boolean>>({ critical: true, review: true, quality: false })
  return (
    <Page narrow>
      <PageHeader title="Settings" description="Your profile, appearance and notification preferences." />

      <Group title="Profile" note="Demo account. There is no real sign-in yet.">
        <div className="inset-list">
          <div className="flex items-center gap-4 p-4"><Avatar name={DEMO_USER.name} size="lg" /><div className="min-w-0"><p className="text-headline text-ink">{DEMO_USER.name}</p><p className="text-callout text-muted">{DEMO_USER.role}</p><StatusBadge status="online" className="mt-2" /></div></div>
        </div>
      </Group>

      <Group title="Appearance" note={`Currently showing the ${resolved} theme.`}>
        <div role="radiogroup" aria-label="Theme" className="inset-list">
          {THEMES.map(({ value, label, Icon }) => (
            <button key={value} type="button" role="radio" aria-checked={preference === value} onClick={() => setPreference(value)}
              className="flex min-h-12 w-full items-center gap-3 px-4 text-left text-body text-ink transition-colors hover:bg-sunken focus-visible:outline-offset-[-2px] active:bg-sunken">
              <Icon className="size-5 text-muted" aria-hidden="true" /><span className="flex-1">{label}</span>
              {preference === value && <Check className="size-5 text-accent-ink" aria-hidden="true" />}
            </button>
          ))}
        </div>
      </Group>

      <Group title="Notifications" note="Demo controls. They are kept in this browser session only and are not connected to any messaging service.">
        <ul className="inset-list">
          {NOTES.map((n) => (
            <li key={n.key} className="flex items-center justify-between gap-4 px-4 py-3">
              <div className="min-w-0"><p className="text-body text-ink">{n.label}</p><p className="text-footnote text-muted">{n.hint}</p></div>
              <Switch label={n.label} checked={!!prefs[n.key]} onChange={(v) => setPrefs((p) => ({ ...p, [n.key]: v }))} />
            </li>
          ))}
        </ul>
      </Group>

      <Group title="About this demo" action={<SimulatedBadge label="Simulated" />}>
        <dl className="inset-list">
          {ABOUT.map(([k, v]) => <div key={k} className="px-4 py-3"><dt className="text-footnote text-muted">{k}</dt><dd className="text-callout text-ink">{v}</dd></div>)}
        </dl>
      </Group>
    </Page>
  )
}
