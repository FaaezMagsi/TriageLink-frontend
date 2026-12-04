import { lazy, Suspense, useEffect, type ComponentType } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { MotionConfig } from 'framer-motion'
import { ThemeProvider } from '@/providers/ThemeProvider'
import { DemoDataProvider } from '@/data/mock'
import { MciProvider } from '@/features/mci/MciProvider'
import { AlertsProvider } from '@/features/alerts/AlertsProvider'
import { MlProvider } from '@/features/ml/MlProvider'
import { VerificationProvider } from '@/features/verification/VerificationProvider'
import { AppShell } from '@/components/layout/AppShell'
import { RequireAuth } from '@/components/layout/RequireAuth'
import { LoadingSkeleton } from '@/components/ui'
import { Page } from '@/components/layout/PageContainer'
import { ROUTES } from '@/app/routes'
import { LoginPage } from '@/pages/LoginPage'
import { ViewTransitionLinks } from '@/app/ViewTransitionLinks'


// Every screen loads on demand, so the first visit downloads only what it needs.
// They are also fetched quietly once the app is idle (see App), so moving between screens never shows a loading flash.
const LOADERS: Array<() => Promise<unknown>> = []
const page = <K extends string>(load: () => Promise<Record<K, ComponentType>>, name: K) => {
  LOADERS.push(load)
  return lazy(() => load().then((m) => ({ default: m[name] })))
}
const OverviewPage = page(() => import('@/pages/OverviewPage'), 'OverviewPage')
const PatientsPage = page(() => import('@/pages/PatientsPage'), 'PatientsPage')
const RegistrationPage = page(() => import('@/pages/RegistrationPage'), 'RegistrationPage')
const PatientDetailsPage = page(() => import('@/pages/PatientDetailsPage'), 'PatientDetailsPage')
const DataQualityPage = page(() => import('@/pages/DataQualityPage'), 'DataQualityPage')
const MlTriagePage = page(() => import('@/pages/MlTriagePage'), 'MlTriagePage')
const TriageQueuePage = page(() => import('@/pages/TriageQueuePage'), 'TriageQueuePage')
const AlertsPage = page(() => import('@/pages/AlertsPage'), 'AlertsPage')
const MciPage = page(() => import('@/pages/MciPage'), 'MciPage')
const AnalyticsPage = page(() => import('@/pages/AnalyticsPage'), 'AnalyticsPage')
const SettingsPage = page(() => import('@/pages/SettingsPage'), 'SettingsPage')
const NotFoundPage = page(() => import('@/pages/NotFoundPage'), 'NotFoundPage')
const DesignSystemPage = page(() => import('@/pages/DesignSystemPage'), 'DesignSystemPage')

export default function App() {
  useEffect(() => {
    const run = () => LOADERS.forEach((load) => { void load() })
    // Older Safari has no idle callback, so fall back to a short timer.
    const idle = window as unknown as { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number; cancelIdleCallback?: (id: number) => void }
    if (idle.requestIdleCallback) { const id = idle.requestIdleCallback(run, { timeout: 3000 }); return () => idle.cancelIdleCallback?.(id) }
    const t = window.setTimeout(run, 1500)
    return () => window.clearTimeout(t)
  }, [])
  return (
    <ThemeProvider>
      <MotionConfig reducedMotion="user">
        <DemoDataProvider>
          <VerificationProvider>
          <MlProvider>
          <AlertsProvider>
          <MciProvider>
        <BrowserRouter>
          <ViewTransitionLinks />
          <Suspense fallback={<Page><LoadingSkeleton lines={4} /></Page>}>
          <Routes>
            <Route path={ROUTES.login.path} element={<LoginPage />} />
            <Route element={<RequireAuth />}>
            <Route element={<AppShell />}>
              <Route index element={<OverviewPage />} />
              {/* Overview and the Emergency Dashboard are one screen now; old links keep working. */}
              <Route path="emergency" element={<Navigate to={ROUTES.overview.path} replace />} />
              <Route path="patients" element={<PatientsPage />} />
              <Route path="patients/new" element={<RegistrationPage />} />
              <Route path="patients/:id" element={<PatientDetailsPage />} />
              <Route path="triage-queue" element={<TriageQueuePage />} />
              <Route path="alerts" element={<AlertsPage />} />
              <Route path="mci" element={<MciPage />} />
              <Route path="analytics" element={<AnalyticsPage />} />
              <Route path="data-quality" element={<DataQualityPage />} />
              <Route path="ml-triage" element={<Navigate to={ROUTES.triageQueue.path} replace />} />
              <Route path="ml-triage/:id" element={<MlTriagePage />} />
              <Route path="settings" element={<SettingsPage />} />
              <Route path="design-system" element={<DesignSystemPage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Route>
            </Route>
          </Routes>
          </Suspense>
        </BrowserRouter>
          </MciProvider>
          </AlertsProvider>
          </MlProvider>
          </VerificationProvider>
        </DemoDataProvider>
      </MotionConfig>
    </ThemeProvider>
  )
}
