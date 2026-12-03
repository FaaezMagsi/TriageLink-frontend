# TriageLink frontend (React + TypeScript + Vite + Tailwind)

Final-year project: an emergency department decision-support interface. **All data is synthetic and simulated. There is no backend, no trained model and no real sign-in.** Not a medical device and not clinically validated.

## Quick start (for anyone who just received the zip)
1. Install **Node.js 22 or newer** from https://nodejs.org (the LTS download is fine). It includes `npm`. This project was built and tested on Node 24.
2. Unzip the folder, open a terminal inside it, and run:

       npm install
       npm run dev

3. Open the address it prints (normally http://localhost:5173). On the sign-in page press **Use demo details**, then **Sign in**.

No database, account, API key or internet connection is needed after `npm install`. If port 5173 is busy, Vite picks the next free port and prints it.

## Run
    npm install
    npm run dev          # http://localhost:5173
    npm run typecheck    # tsc -b, must print nothing
    npm run lint         # oxlint
    npm run build        # typecheck + production build into dist/
    npm run preview      # serve dist/ at http://localhost:4173

Demo sign-in: `demo@triagelink.test` / `TriageDemo1!` (checked in the browser only). `/design-system` is a developer page that shows every token and base component; it is not linked from the menus.

## Structure
    src/app/routes.ts          one description of every screen (path, title, icon, sidebar group) and breadcrumbs
    src/styles/                tokens.css (light + dark) and index.css (Tailwind mapping, type scale)
    src/design/                motion presets and chart styling (Recharts reads CSS variables)
    src/hooks/ src/providers/  clock, dialog behaviour; theme (light / dark / system, saved)
    src/lib/                   validation, verification, ml, severity, vitals, time (shared rules, no UI)
    src/types/                 shared types (Severity etc.)
    src/data/mock/             ALL simulated data: seeded generator, records, issues, ML simulator, alerts, MCI, analytics
    src/components/ui/         design-system components (Button, Card, Field, Modal, Table, Tabs, badges, SimulatedBadge ...)
    src/components/layout/     AppShell, Sidebar, MobileDrawer, Topbar, GlobalSearch, NotificationsMenu, UserMenu
    src/components/ml|validation/   shared badges and notices for ML state and data quality
    src/features/<module>/     one folder per module: overview, dashboard, patients (+details), registration,
                               triage-queue, data-quality, verification, ml, alerts, mci, analytics, settings
    src/pages/                 thin route files that re-export or lazy-load the feature pages
    legacy-v0/                 archived Phase-0 prototype (not compiled)

State: React context providers (demo data clock, verification, ML, alerts, MCI). Staff actions are kept in memory and reset on reload. Every route is code-split with `React.lazy`.

## Routes
    /login  /  /emergency  /patients  /patients/new  /patients/:id  /triage-queue  /ml-triage/:id
    /data-quality  /alerts  /mci  /analytics  /settings  /design-system (developer page)
    /ml-triage redirects to /triage-queue. Unknown addresses show a not-found page.

## Rules
* Severity colours (Low / Moderate / High / Critical) mean clinical priority only. Data-quality flags use their own badge.
* The model gives a suggestion for clinician review. Never present it as a decision or diagnosis.
* Data is synthetic. Keep the "Simulated" label visible (use `SimulatedBadge`).
* Never change a clinical value silently. Keep the original beside any correction.

## Phase 3: Login and Emergency Overview

- `/login` is a **demo sign-in**. There is no server: it checks `demo@triagelink.test` / `TriageDemo1!` in the browser. It is not real authentication, creates no session and does not guard routes. "Remember me" stores only the email in localStorage, never the password.
- `/emergency` is the Emergency Overview dashboard (`src/features/dashboard/`).
- All dashboard data is simulated from one place: `src/data/mock/`. A seeded generator builds about 3,300 fictional encounters over 30 days using complaints, vitals, priority mix and hour-of-day pattern from the synthetic dataset. **Refresh** advances a simulated clock by 6 minutes; nothing is fetched.
- Filters: the date range and priority filter apply to arrivals, status and the table. KPIs about rooms and queue, department status, capacity and alerts always show the department "right now".
- The top bar notifications, global search and sidebar alert badge read the same simulated data.

### Calm dashboard layout

The Emergency Overview was simplified: three key numbers (Critical, Waiting, Rooms free), a "Needs attention" list, a room map (one dot per room, coloured by patient priority), arrivals with summary totals, the triage mix (click a priority to filter) and a five-column patient list. Clicking a patient opens a quick view with ID, doctor and room zone, and "Open full record" goes to the details page.

## Phase 4: Patient management

Routes: `/patients` (list), `/patients/new` (registration), `/patients/:id` (details, tabs synced to `?tab=`).

- **Registration**: React Hook Form + Zod. Required fields and hard-range errors block submit. "Usual range" values and an age/date-of-birth mismatch only show a warning; entered values are never changed. Save Draft uses browser localStorage only. Submit is a simulation: nothing is saved anywhere.
- **List**: search, priority and status filters, sorting, pagination. State lives in the URL.
- **Details**: Overview, Initial Assessment, Data Quality, ML Assessment (layout only, not connected), Clinical Notes, Timeline, Post Assessment.
- Post-assessment fields (diagnosis, discharge, investigations) are shown separately and are never inputs to the triage suggestion.
- All records are fictional and generated from `src/data/mock/` (seeded, deterministic).

## Phase 5: Data quality and validation

- **One place for the rules**: `src/lib/validation.ts` (categories, limits, unit-mismatch hints) and `src/lib/verification.ts` (statuses, summaries). Every screen calls these; nothing re-implements a check.
- **Categories**: missing, invalid, suspicious, possible unit mismatch, needs staff verification.
- **Never silent**: a value is never changed, converted or guessed. Staff can Verify (only for values that could be right), Edit (needs a source note, the original is kept) or Mark as reviewed (value stays unconfirmed). Each action is logged with time and staff name in the verification history.
- **Where it shows**: `/data-quality` dashboard, Overview card, patient list, triage queue, patient details (banner, Initial Assessment, Data Quality tab), registration (live notes and confirmation list) and the ML tab (suggestion on hold while blocking inputs are unconfirmed).
- **Demo only**: staff actions live in memory and reset on reload. About 1 in 11 demo patients carries a fictional entry slip (SBP 400, SpO2 150, HR -5, age -3, temperature 99, GCS 18, missing vitals and others).
- **Thresholds are demonstration values and have not been clinically validated.**
- Registration no longer blocks implausible numbers. It flags them, saves them as typed, and marks them unverified.

## Phase 6: ML-assisted triage and Triage Queue

**There is no trained model.** Every ML result is produced by a demo generator (`src/data/mock/ml-sim.ts`), labelled "Simulated" everywhere, with model version `SIMULATED-DEMO-0`. The generator takes the dataset label of the demo patient and nudges it for a few patients so a disagreement can be shown. It is not a prediction.

- **Routes**: `/triage-queue` (queue) and `/ml-triage/:id` (ML assessment page). The same view is the ML Assessment tab of the patient record.
- **States**: Pending, Completed, Insufficient data, Unverified input, Low confidence, Service unavailable, Clinician review required.
- **Two separate values**: the ML predicted category and the clinician-confirmed priority are different fields, shown side by side, never merged. "Differs from ML" is shown when they disagree.
- **No confidence number** and **no model explanation** are shown, because the demo has none. The factors list is a plain range check, labelled as not an explanation.
- **Unverified inputs** (Phase 5) put the assessment on hold. Missing three or more vitals gives "Insufficient data". The clinician can still set a priority in every state, so triage never waits for the ML service.
- **Demo only**: Run, Retry, Confirm priority and Request reassessment live in memory and reset on reload.
- Post-assessment fields are listed as excluded and never shown on the ML screens.

## Phase 7: Critical Alerts, MCI Management, Analytics

- **Critical Alerts (`/alerts`)**: six alert types with severity, patient, description, time, status, responsible staff and an action link. Filters All / Critical / High / Moderate / Resolved, type filter, Acknowledge, Resolve (note required) and an alert history.
- **MCI Management (`/mci`)**: never activates by itself. Activation is two steps: incident details with a chosen authorising person, then a review with a checkbox and typing `ACTIVATE`. After activation, 40 fictional casualties arrive over about 90 simulated minutes ("Advance 10 min"). Resource totals are illustrative.
- **Analytics & Reports (`/analytics`)**: Recharts; Today / 7 days / 30 days / custom dates; Daily / Weekly / Monthly trends (history is 30 days, so monthly shows at most two months); CSV export and print / save as PDF; empty states. Arrival mode is assigned for the demo because the dataset has no such field. Waiting time is arrival to treatment start in the simulation.

## Phase 8: Polish and quality assurance

- Built the Overview and Settings screens (they were placeholders). Removed the placeholder page component.
- One shared `SimulatedBadge`; page titles now match the menu labels.
- Routes are code-split (largest chunk 410 kB, down from a single 1.25 MB bundle).
- Accessibility: header landmark, one `h1` per page, correct heading order, keyboard-focusable scrolling tables, contrast fixes, skip link is the first Tab stop on first load. Axe-core (WCAG 2 A/AA, 2.1 AA, best practice) reports 0 violations on 13 routes in light and dark at desktop and mobile widths. Axe does not test every state (open modals, every tab).
- Removed unused code. Patient table hides Gender and Doctor below 1536 px so the table fits laptop screens; both remain on the patient record.
- Automated tests were run with Playwright in the build environment and are not shipped in this folder.
