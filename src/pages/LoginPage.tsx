import { useEffect, useState } from 'react'
import { transitionTo } from '@/app/view-transition'
import { haptic } from '@/lib/haptics'
import { useLocation, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Activity, CircleAlert, Eye, EyeOff, Gauge, ShieldCheck, Siren } from 'lucide-react'
import { Button, Checkbox, Field, IconButton, Input, Modal, PrimaryButton, Notice, Well } from '@/components/ui'
import { Hero3D } from '@/components/ui/Hero3D'
import { ThemeSwitch } from '@/components/layout/ThemeSwitch'
import { ROUTES } from '@/app/routes'
import { signIn } from '@/lib/session'

/** Demo-only credentials. They are in the source on purpose: there is no server and nothing here is secret. */
const DEMO_EMAIL = 'demo@triagelink.test'
const DEMO_PASSWORD = 'TriageDemo1!'
const REMEMBER_KEY = 'triagelink-remember-email'

const schema = z.object({
  email: z.string().trim().min(1, 'Enter your email address.').pipe(z.email('Enter a valid email address, like name@hospital.example.')),
  password: z.string().min(1, 'Enter your password.').min(8, 'Passwords have at least 8 characters.'),
  remember: z.boolean(),
})
type Values = z.infer<typeof schema>

function readRemembered(): string {
  try { return localStorage.getItem(REMEMBER_KEY) ?? '' } catch { return '' }
}

const POINTS = [
  { Icon: Gauge, title: 'Department overview', text: 'Queue, rooms and alerts in one calm view.' },
  { Icon: Siren, title: 'Suggestions, not decisions', text: 'Every priority is reviewed by a clinician.' },
  { Icon: ShieldCheck, title: 'Data-quality checks', text: 'Unusual or missing values are flagged first.' },
]

export function LoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const [showPassword, setShowPassword] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [forgotOpen, setForgotOpen] = useState(false)
  const [signedIn, setSignedIn] = useState(false)
  const remembered = readRemembered()

  const { register, handleSubmit, setValue, clearErrors, formState: { errors, isSubmitting } } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { email: remembered, password: '', remember: remembered !== '' },
  })

  useEffect(() => { document.title = 'Sign in · TriageLink' }, [])

  const onSubmit = handleSubmit(async (v, event) => {
    const button = (event?.target as HTMLElement | undefined)?.querySelector('button[type="submit"]')
    setFormError(null)
    await new Promise((r) => setTimeout(r, 900)) // pretend to contact a server
    if (v.email.toLowerCase() !== DEMO_EMAIL || v.password !== DEMO_PASSWORD) {
      setFormError('That email and password do not match the demo account. Use the demo details shown below.')
      return
    }
    try {
      if (v.remember) localStorage.setItem(REMEMBER_KEY, v.email) // only the email, never the password
      else localStorage.removeItem(REMEMBER_KEY)
    } catch { /* storage blocked: sign-in still works */ }
    signIn()
    haptic('success')
    setSignedIn(true)
    await new Promise((r) => setTimeout(r, 420)) // long enough to see the tick
    const from = (location.state as { from?: string } | null)?.from
    const to = from && from !== ROUTES.login.path ? from : ROUTES.overview.path
    transitionTo((path) => navigate(path, { replace: true }), to, null, button)
  })

  const fillDemo = () => {
    setValue('email', DEMO_EMAIL, { shouldDirty: true })
    setValue('password', DEMO_PASSWORD, { shouldDirty: true })
    clearErrors()
    setFormError(null)
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
      {/* Brand panel: always dark so it looks the same in both themes. */}
      <aside className="relative hidden overflow-hidden bg-[var(--hero-bg)] p-14 text-white lg:flex lg:flex-col lg:justify-between xl:p-16">
        <div aria-hidden="true" className="pointer-events-none absolute -right-32 -top-32 size-[34rem] rounded-full bg-[var(--hero-orb)] opacity-[0.22] blur-[120px]" />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-40 -left-24 size-[30rem] rounded-full bg-[#9a3f7a] opacity-[0.16] blur-[120px]" />
        <Hero3D className="absolute right-12 top-1/2 hidden origin-right -translate-y-1/2 scale-[0.9] min-[1700px]:block min-[2000px]:scale-100" />
        <div className="relative flex items-center gap-3">
          <span className="grid size-12 place-items-center rounded-[16px] bg-white text-black"><Activity className="size-6" aria-hidden="true" /></span>
          <span className="text-title2">TriageLink</span>
        </div>
        <div className="relative max-w-[27rem]">
          <h1 className="text-[2.75rem] font-bold leading-[1.08] tracking-[-0.03em]">Clear sight of the whole emergency department.</h1>
          <p className="mt-5 text-body text-white/70">Decision support that helps your team see who needs attention first, and why.</p>
          <ul className="mt-10 flex flex-col gap-5">
            {POINTS.map(({ Icon, title, text }) => (
              <li key={title} className="flex items-start gap-4">
                <span className="grid size-11 shrink-0 place-items-center rounded-[14px] bg-white/10 ring-1 ring-white/15"><Icon className="size-5" aria-hidden="true" /></span>
                <span><span className="block text-headline">{title}</span><span className="block text-callout text-white/65">{text}</span></span>
              </li>
            ))}
          </ul>
        </div>
        <p className="relative max-w-md text-footnote text-white/55">Final-year project demo using synthetic data. Not a medical device and not clinically validated.</p>
      </aside>

      <main className="relative flex flex-col justify-center px-4 pb-8 pt-20 sm:px-10">
        <div className="absolute right-4 top-4 sm:right-6 sm:top-6"><ThemeSwitch /></div>
        <div className="material-card mx-auto w-full max-w-[30rem] rounded-2xl p-6 sm:p-9">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <span className="grid size-12 place-items-center rounded-[16px] bg-primary text-primary-ink"><Activity className="size-6" aria-hidden="true" /></span>
            <span><span className="block text-title3 text-ink">TriageLink</span><span className="block text-footnote text-muted">Emergency Decision Support</span></span>
          </div>

          <h2 className="text-title1 text-ink">Welcome back</h2>
          <p className="mt-2 text-body text-muted">Sign in to open the emergency overview.</p>

          {formError && (
            <Notice role="alert" tone="error" icon={CircleAlert} className="mt-6">{formError}</Notice>
          )}

          <form onSubmit={onSubmit} noValidate className="mt-6 flex flex-col gap-5" aria-label="Sign in">
            <Field label="Email" error={errors.email?.message}>
              {(p) => <Input {...p} type="email" autoComplete="username" placeholder="name@hospital.example" disabled={isSubmitting} {...register('email')} />}
            </Field>
            <Field label="Password" error={errors.password?.message}>
              {(p) => (
                <div className="relative">
                  <Input {...p} type={showPassword ? 'text' : 'password'} autoComplete="current-password" placeholder="Your password" className="pr-14" disabled={isSubmitting} {...register('password')} />
                  <IconButton
                    label={showPassword ? 'Hide password' : 'Show password'}
                    aria-pressed={showPassword}
                    variant="plain"
                    size="sm"
                    className="absolute right-2 top-1/2 -translate-y-1/2"
                    icon={showPassword ? <EyeOff /> : <Eye />}
                    onClick={() => setShowPassword((s) => !s)}
                  />
                </div>
              )}
            </Field>

            <div className="-mt-1 flex items-center justify-between gap-3">
              <Checkbox label="Remember me" disabled={isSubmitting} {...register('remember')} />
              <button type="button" onClick={() => setForgotOpen(true)} className="rounded-md px-2 py-2 pointer-coarse:min-h-11 text-callout font-semibold text-accent-ink hover:bg-sunken">Forgot password?</button>
            </div>

            <PrimaryButton type="submit" size="lg" fullWidth loading={isSubmitting} success={signedIn}>{signedIn ? 'Signed in' : isSubmitting ? 'Signing in…' : 'Sign in'}</PrimaryButton>
          </form>

          <Well as="section" aria-label="Demo sign-in" className="mt-8">
            <p className="text-callout font-semibold text-ink">Demo sign-in only</p>
            <p className="mt-1 text-footnote text-muted">No server is connected, so this is not real authentication and nothing here is secured. It only checks the details below in your browser.</p>
            <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-footnote">
              <dt className="text-muted">Email</dt><dd className="num select-all font-medium text-ink">{DEMO_EMAIL}</dd>
              <dt className="text-muted">Password</dt><dd className="num select-all font-medium text-ink">{DEMO_PASSWORD}</dd>
            </dl>
            <Button variant="secondary" size="sm" className="mt-4" onClick={fillDemo} disabled={isSubmitting}>Use demo details</Button>
          </Well>

          <p className="mt-8 text-center text-footnote text-muted lg:hidden">Synthetic data. Not clinically validated. Clinicians make every triage decision.</p>
        </div>
      </main>

      <Modal
        open={forgotOpen}
        onClose={() => setForgotOpen(false)}
        title="Password reset"
        description="Password reset is not available in this demo because there are no real accounts. Use the demo details on the sign-in page."
        footer={<PrimaryButton onClick={() => setForgotOpen(false)}>Got it</PrimaryButton>}
      />
    </div>
  )
}
