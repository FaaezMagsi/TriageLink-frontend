import { useState, type ReactNode } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Bell, Plus, Settings, Trash2 } from 'lucide-react'
import { Page } from '@/components/layout/PageContainer'
import { ThemeToggle } from '@/components/layout/ThemeToggle'
import { Avatar, Button, Card, CardHeader, Checkbox, Chip, Dropdown, DropdownItem, DropdownSeparator, EmptyState, ErrorState, Field, FlagBadge, IconButton, Input, LoadingSkeleton, Modal, PageHeader, PrimaryButton, Radio, RadioGroup, SearchInput, SecondaryButton, SegmentedControl, Select, SeverityBadge, Spinner, StatTile, StatusBadge, Switch, Table, TableWrap, TBody, TD, TH, THead, Tabs, TabPanel, Tooltip as HintTooltip, TR, Textarea } from '@/components/ui'
import { chart } from '@/design/chart'
import { SEVERITY_STYLE } from '@/lib/severity'
import { SEVERITIES, type ArrivalMode } from '@/types/triage'
import sample from '@/data/sample-queue.json'

function Section({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-5" aria-labelledby={`s-${title}`}>
      <div>
        <h2 id={`s-${title}`} className="text-title2 text-ink">{title}</h2>
        {description && <p className="mt-1 max-w-2xl text-body text-muted">{description}</p>}
      </div>
      {children}
    </section>
  )
}

const Swatch = ({ name, cls, note }: { name: string; cls: string; note?: string }) => (
  <div className="flex flex-col gap-2">
    <div className={`h-16 rounded-md border border-line ${cls}`} />
    <div><div className="text-callout font-semibold text-ink">{name}</div>{note && <div className="text-footnote text-muted">{note}</div>}</div>
  </div>
)

// React Hook Form + Zod pattern the real intake form will use.
const vitalsSchema = z.object({
  age: z.number({ error: 'Enter the age in years.' }).int('Use whole years.').min(0, 'Age cannot be below 0.').max(120, 'Age cannot be above 120.'),
  spo2: z.number({ error: 'Enter SpO2 as a percentage.' }).min(1, 'SpO2 must be between 1 and 100.').max(100, 'SpO2 must be between 1 and 100.'),
  note: z.string().max(140, 'Keep the note under 140 characters.').optional(),
})
type VitalsForm = z.infer<typeof vitalsSchema>

function FormDemo() {
  const [saved, setSaved] = useState<VitalsForm | null>(null)
  const { register, handleSubmit, formState: { errors, isSubmitting }, reset } = useForm<VitalsForm>({ resolver: zodResolver(vitalsSchema) })
  return (
    <Card>
      <CardHeader title="Validated form" description="React Hook Form with a Zod schema. Errors appear under the field and are read out by screen readers." />
      <form noValidate onSubmit={handleSubmit((v) => setSaved(v))} className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <Field label="Age" error={errors.age?.message}>{(p) => <Input {...p} inputMode="numeric" suffix="years" placeholder="e.g. 42" {...register('age', { valueAsNumber: true })} />}</Field>
        <Field label="SpO2" hint="Try 150 to see an error." error={errors.spo2?.message}>{(p) => <Input {...p} inputMode="decimal" suffix="%" placeholder="e.g. 96" {...register('spo2', { valueAsNumber: true })} />}</Field>
        <div className="sm:col-span-2"><Field label="Note" error={errors.note?.message}>{(p) => <Textarea {...p} placeholder="Optional" {...register('note')} />}</Field></div>
        <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
          <Button type="submit" loading={isSubmitting}>Save vitals</Button>
          <Button type="button" variant="ghost" onClick={() => { reset(); setSaved(null) }}>Clear</Button>
          {saved && <FlagBadge level="ok">Saved: age {saved.age}, SpO2 {saved.spo2}%</FlagBadge>}
        </div>
      </form>
    </Card>
  )
}

const hours = sample.agg.hours.map((n, h) => ({ h: String(h).padStart(2, '0'), n }))
const mix = SEVERITIES.map((s, i) => ({ s, n: sample.agg.labels[i] ?? 0 }))

export function DesignSystemPage() {
  const [arrival, setArrival] = useState<ArrivalMode>('Walk-in')
  const [history, setHistory] = useState<string[]>(['Hypertension'])
  const [alerts, setAlerts] = useState(true)
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [tab, setTab] = useState<'a' | 'b' | 'c'>('a')
  const toggle = (h: string) => setHistory((cur) => (cur.includes(h) ? cur.filter((x) => x !== h) : [...cur, h]))

  return (
    <Page>
      <PageHeader title="Design system" description="Tokens and base components for TriageLink. Everything here is used by the real screens. Switch the theme to check both." actions={<ThemeToggle className="w-44" />} />

      <Section title="Colour" description="Neutral grounds with one aubergine tint for the main action. Severity colours are reserved for clinical priority so they always mean the same thing. Status colours (success, warning, error) are separate tokens for outcomes and validation.">
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-6">
          <Swatch name="Background" cls="bg-bg" note="App canvas" />
          <Swatch name="Surface" cls="bg-surface" note="Cards" />
          <Swatch name="Sunken" cls="bg-sunken" note="Inputs, wells" />
          <Swatch name="Primary" cls="bg-primary" note="Main action" />
          <Swatch name="Accent" cls="bg-accent" note="Links, focus" />
          <Swatch name="Accent tint" cls="bg-accent-tint" note="Soft actions" />
          <Swatch name="Separator" cls="bg-line" note="Row hairlines" />
          <Swatch name="Control" cls="bg-control" note="Control boundaries, 3:1" />
          <Swatch name="Focus" cls="bg-focus" note="Keyboard ring" />
          <Swatch name="Success" cls="bg-success-tint" note="Outcome, passed" />
          <Swatch name="Warning" cls="bg-warning-tint" note="Needs a look" />
          <Swatch name="Error" cls="bg-error-tint" note="Invalid, failed" />
        </div>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {SEVERITIES.map((s) => (<div key={s} className="flex flex-col gap-2"><div className={`flex h-16 items-center justify-between rounded-md px-4 ${SEVERITY_STYLE[s].tint}`}><span className={`text-headline ${SEVERITY_STYLE[s].text}`}>{s}</span><span className={`size-3 rounded-full ${SEVERITY_STYLE[s].dot}`} /></div><div className="text-footnote text-muted">{SEVERITY_STYLE[s].hint}</div></div>))}
        </div>
      </Section>

      <Section title="Typography" description="Inter, with an Apple-style scale. Weights: 400 body, 500 interface, 600 headings and buttons. Tabular numerals for vitals and counts.">
        <Card className="flex flex-col gap-4">
          <div className="text-largetitle">Display and primary values · 36</div>
          <div className="text-title1">Page heading · 28</div>
          <div className="text-title2">Section heading · 22</div>
          <div className="text-title3">Card heading · 18</div>
          <div className="text-headline">Headline · 16 semibold</div>
          <div className="text-body">Body · 16. Patient arrived by ambulance with shortness of breath.</div>
          <div className="text-callout text-muted">Supporting text · 15 muted</div>
          <div className="text-footnote text-muted">Label and hint · 13</div>
          <div className="text-caption text-muted">Metadata · 12</div>
          <div className="num text-title2">HR 162 · BP 90/54 · SpO2 86%</div>
        </Card>
      </Section>

      <Section title="Spacing, radius and shadow" description="4 px grid with named roles: page, section, card, form, table row, navigation. Radii 6 / 8 / 12 / 16 / 20 / 28. Elevation is a hairline plus a restrained shadow; glass is used only on sticky bars.">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Card variant="flat"><p className="mb-3 text-callout font-semibold">Spacing</p><div className="flex items-end gap-2">{[1, 2, 3, 4, 6, 8, 12].map((n) => <div key={n} className="flex flex-col items-center gap-1"><div className="w-3 rounded-sm bg-accent" style={{ height: n * 4 }} /><span className="text-caption text-muted">{n * 4}</span></div>)}</div></Card>
          <Card variant="flat"><p className="mb-3 text-callout font-semibold">Radius</p><div className="flex items-end gap-2">{(['rounded-xs', 'rounded-sm', 'rounded-md', 'rounded-lg', 'rounded-xl', 'rounded-full'] as const).map((r) => <div key={r} className={`size-10 bg-accent-tint ${r}`} title={r} />)}</div></Card>
          <Card variant="flat"><p className="mb-3 text-callout font-semibold">Shadow</p><div className="flex gap-3">{(['shadow-xs', 'shadow-sm', 'shadow-md', 'shadow-lg'] as const).map((s) => <div key={s} className={`size-12 rounded-md bg-raised ${s}`} title={s} />)}</div></Card>
        </div>
      </Section>

      <Section title="Buttons" description="Filled, with one corner shape. One primary action per screen.">
        <Card className="flex flex-wrap items-center gap-3">
          <Button leftIcon={<Plus className="size-5" />}>Add patient</Button>
          <Button variant="secondary">Recheck vitals</Button>
          <Button variant="ghost">Clear</Button>
          <Button variant="danger" leftIcon={<Trash2 className="size-5" />}>Remove</Button>
          <Button loading>Saving</Button>
          <Button disabled>Disabled</Button>
          <Button size="sm">Small</Button>
          <Button size="lg">Large</Button>
        </Card>
      </Section>

      <Section title="Cards and badges">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <Card><CardHeader title="Elevated" description="Default card for main content." /><div className="flex flex-wrap gap-2">{SEVERITIES.map((s) => <SeverityBadge key={s} level={s} />)}</div></Card>
          <Card variant="flat"><CardHeader title="Flat" description="Bordered card for dense areas." /><div className="flex flex-wrap gap-2"><FlagBadge level="error">ERR_SPO2_RANGE</FlagBadge><FlagBadge level="warn">WARN_NARROW_PULSE_PRESSURE</FlagBadge><FlagBadge level="miss">MISS_RR</FlagBadge><FlagBadge level="info">INFO_MISSING_PAIN</FlagBadge><FlagBadge level="ok">Passed</FlagBadge></div></Card>
          <Card variant="tinted"><CardHeader title="Tinted" description="Quiet grouping inside a screen." /><SeverityBadge level="Critical" size="lg" /></Card>
        </div>
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {[...SEVERITIES].reverse().map((s, i) => <StatTile key={s} label={s} value={[8, 6, 15, 11][i] ?? 0} hint={SEVERITY_STYLE[s].hint} tint={SEVERITY_STYLE[s].tint} text={SEVERITY_STYLE[s].text} dot={SEVERITY_STYLE[s].dot} />)}
        </div>
      </Section>

      <Section title="Forms" description="48 px fields with a visible boundary, a solid focus outline and plain error messages with an icon.">
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <Card className="flex flex-col gap-5">
            <Field label="Chief complaint">{(p) => <Select {...p} defaultValue=""><option value="" disabled>Select a complaint</option><option>Chest pain</option><option>Shortness of breath</option><option>Fever</option></Select>}</Field>
            <div className="flex flex-col gap-2"><span className="pl-1 text-callout font-semibold text-muted">Arrival mode</span><SegmentedControl label="Arrival mode" options={['Walk-in', 'Ambulance', 'Referred', 'Other'] as const} value={arrival} onChange={setArrival} /></div>
            <div className="flex flex-col gap-2"><span className="pl-1 text-callout font-semibold text-muted">Medical history</span><div className="flex flex-wrap gap-2">{['Hypertension', 'Diabetes mellitus', 'Asthma / COPD', 'Epilepsy'].map((h) => <Chip key={h} pressed={history.includes(h)} onClick={() => toggle(h)}>{h}</Chip>)}</div></div>
            <div className="flex items-center justify-between rounded-md bg-sunken px-4 py-3"><span className="text-body font-medium">Critical-case alerts</span><Switch checked={alerts} onChange={setAlerts} label="Critical-case alerts" /></div>
          </Card>
          <FormDemo />
        </div>
      </Section>

      <Section title="Interaction states" description="Every control defines rest, hover, pressed, focus, disabled and, where it applies, loading and error. Press Tab to see the focus ring.">
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <Card className="flex flex-col gap-5">
            <div className="flex flex-wrap items-center gap-3"><Button>Rest</Button><Button loading>Loading</Button><Button disabled>Disabled</Button><Button variant="danger">Danger</Button></div>
            <div className="flex flex-wrap items-center gap-6"><Checkbox label="Checkbox" defaultChecked /><Checkbox label="Disabled" disabled /><Switch checked onChange={() => {}} label="On" /><Switch checked={false} onChange={() => {}} label="Off" /><Switch checked={false} onChange={() => {}} label="Disabled" disabled /></div>
            <RadioGroup legend="Radio group"><Radio name="ds-radio" label="Confirm priority" hint="Keep the suggested category" defaultChecked /><Radio name="ds-radio" label="Change priority" /><Radio name="ds-radio" label="Unavailable" disabled /></RadioGroup>
            <div className="flex items-center gap-4"><HintTooltip label="Notifications" side="bottom"><IconButton label="Notifications" icon={<Bell />} /></HintTooltip><Spinner label="Loading patients" /></div>
          </Card>
          <Card className="flex flex-col gap-5">
            <Field label="Default" hint="Hint text sits under the field.">{(p) => <Input {...p} placeholder="Placeholder" />}</Field>
            <Field label="Error" error="Enter a value between 1 and 100.">{(p) => <Input {...p} defaultValue="150" />}</Field>
            <Field label="Disabled">{(p) => <Input {...p} disabled defaultValue="Not editable" />}</Field>
          </Card>
        </div>
        <Tabs idBase="ds" label="Example tabs" tabs={[{ id: 'a', label: 'Overview' }, { id: 'b', label: 'Vitals' }, { id: 'c', label: 'Notes' }]} value={tab} onChange={setTab} />
        <TabPanel idBase="ds" id={tab} active><p className="text-callout text-muted">Tab panel for {tab === 'a' ? 'Overview' : tab === 'b' ? 'Vitals' : 'Notes'}. Arrow keys, Home and End move between tabs.</p></TabPanel>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <EmptyState title="No alerts" description="Nothing needs attention right now." />
          <ErrorState title="Could not load the queue" description="The connection dropped. Check the network and try again." action={<Button variant="secondary" size="sm">Try again</Button>} />
        </div>
      </Section>

      <Section title="Table" description="Used for the queue and dataset explorer.">
        <TableWrap>
          <Table>
            <THead><tr><TH>Priority</TH><TH>Patient</TH><TH>Heart rate</TH><TH>SpO2</TH><TH className="text-right">Waiting</TH></tr></THead>
            <TBody>
              {sample.queue.slice(0, 5).map((p) => (
                <TR key={p.Encounter_ID} interactive>
                  <TD><SeverityBadge level={p.label as (typeof SEVERITIES)[number]} /></TD>
                  <TD><div className="font-semibold">{p.Chief_Complaint}</div><div className="num text-footnote text-muted">{p.Encounter_ID}</div></TD>
                  <TD className="num">{p.Heart_Rate_bpm ?? 'n/a'}</TD>
                  <TD className="num">{p.SpO2_percent ?? 'n/a'}</TD>
                  <TD className="num text-right text-muted">sample</TD>
                </TR>
              ))}
            </TBody>
          </Table>
        </TableWrap>
      </Section>

      <Section title="Charts" description="Recharts, coloured from the same tokens, so they follow the theme.">
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader title="Arrivals by hour" description={`All ${sample.agg.total.toLocaleString()} dataset encounters`} />
            <div className="h-56" role="img" aria-label="Area chart of arrivals by hour of day">
              <ResponsiveContainer>
                <AreaChart data={hours} margin={{ left: -20, right: 4, top: 4 }}>
                  <defs><linearGradient id="ds-area" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={chart.primary} stopOpacity={0.28} /><stop offset="100%" stopColor={chart.primary} stopOpacity={0} /></linearGradient></defs>
                  <CartesianGrid stroke={chart.grid} vertical={false} />
                  <XAxis dataKey="h" tick={chart.tick} tickLine={false} axisLine={false} interval={3} />
                  <YAxis tick={chart.tick} tickLine={false} axisLine={false} />
                  <Tooltip contentStyle={chart.tooltip} formatter={(v) => [v, 'Arrivals']} labelFormatter={(h) => `${h}:00`} />
                  <Area type="monotone" dataKey="n" stroke={chart.primary} strokeWidth={2.5} fill="url(#ds-area)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </Card>
          <Card>
            <CardHeader title="Priority mix" description="Dataset labels across all encounters" />
            <div className="h-56" role="img" aria-label="Bar chart of encounters per priority level">
              <ResponsiveContainer>
                <BarChart data={mix} layout="vertical" margin={{ left: 8, right: 16 }}>
                  <XAxis type="number" hide />
                  <YAxis type="category" dataKey="s" tick={{ ...chart.tick, fill: 'var(--ink)' }} tickLine={false} axisLine={false} width={80} />
                  <Tooltip cursor={{ fill: 'var(--sunken)' }} contentStyle={chart.tooltip} />
                  <Bar dataKey="n" radius={8} barSize={20}>{mix.map((m) => <Cell key={m.s} fill={chart.severity[m.s]} />)}</Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </div>
      </Section>

      <Section title="Shell components" description="Used by the sidebar, topbar and every page header.">
        <Card className="flex flex-col gap-6">
          <div className="flex flex-wrap items-center gap-3">
            <PrimaryButton leftIcon={<Plus className="size-5" />}>Primary</PrimaryButton>
            <SecondaryButton>Secondary</SecondaryButton>
            <IconButton label="Notifications" icon={<Bell />} badge={3} />
            <IconButton label="Settings" icon={<Settings />} variant="tint" />
            <IconButton label="Settings, plain" icon={<Settings />} variant="plain" />
            <Avatar name="Dr. Sana Malik" status="online" />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status="online" /><StatusBadge status="away" /><StatusBadge status="offline" /><StatusBadge status="syncing" /><StatusBadge status="planned" />
          </div>
          <div className="flex flex-wrap items-start gap-4">
            <SearchInput className="w-full max-w-sm" value={query} onValueChange={setQuery} placeholder="Search patients" aria-label="Search patients" hint="Ctrl K" />
            <Dropdown trigger={({ props }) => <SecondaryButton {...props}>Open menu</SecondaryButton>} align="start">
              <DropdownItem icon={<Settings />}>Settings</DropdownItem>
              <DropdownSeparator />
              <DropdownItem danger icon={<Trash2 />}>Remove</DropdownItem>
            </Dropdown>
          </div>
        </Card>
      </Section>

      <Section title="Dialog and loading">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <Card className="flex flex-wrap items-center gap-4"><Button variant="secondary" onClick={() => setOpen(true)}>Open dialog</Button></Card>
          <LoadingSkeleton variant="list" lines={2} className="rounded-xl bg-surface p-card shadow-md" />
        </div>
        <Modal open={open} onClose={() => setOpen(false)} title="Escalate to critical?" description="This alerts the on-duty clinician. A clinician confirms the final priority." footer={<><Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button><Button variant="danger" onClick={() => setOpen(false)}>Escalate</Button></>}>
          <p className="text-callout text-ink-2">TriageLink only suggests a priority. It does not make triage decisions.</p>
        </Modal>
      </Section>
    </Page>
  )
}
