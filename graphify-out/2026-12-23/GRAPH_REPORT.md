# Graph Report - keplix-webpage-vendors  (2026-12-23)

## Corpus Check
- 325 files · ~244,109 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 1739 nodes · 6163 edges · 101 communities (81 shown, 20 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS · INFERRED: 16 edges (avg confidence: 0.57)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `39845a20`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- jobflow.ts
- groupE.ts
- api.ts
- useCan
- stock.test.tsx
- PayView.tsx
- today/page.tsx
- SignupForm.tsx
- sales/page.tsx
- PhNewJob.tsx
- phone/index.tsx
- export/page.tsx
- serverText.ts
- StockPicker.tsx
- customers-boards.test.tsx
- compilerOptions
- SetupWizard.tsx
- jobs/[id]/print/page.tsx
- Lookup.tsx
- ui/index.tsx
- handover/page.tsx
- app/staff/page.tsx
- LoginForm.tsx
- hi.ts
- jobs/[id]/page.tsx
- session.ts
- dates.ts
- AppShell.tsx
- appointments/new/page.tsx
- renderAs
- team2.ts
- garage-profile.test.tsx
- customers/new/page.tsx
- auth/kit.tsx
- useAppTour.ts
- tk
- api.contract.test.ts
- devDependencies
- audit/page.tsx
- ResetForm.tsx
- dependencies
- bugwave-english-and-retries.test.tsx
- src/app/layout.tsx
- sentryScrub.ts
- roles-editor.test.tsx
- page-guards.test.tsx
- jobs/new/page.tsx
- i18n.ts
- nav-roles.test.tsx
- package.json
- finance.test.tsx
- carName
- staff/[id]/page.tsx
- frontend-engineer.md
- CLAUDE.md
- next.config.ts
- useT
- jsdom
- vercel.json
- bills/[id]/page.tsx
- udhaarMoney.contract.test.ts
- AGENTS.md
- privacy.contract.test.ts
- dev/page.tsx
- JobStatus
- customers.test.tsx
- @testing-library/dom
- @testing-library/jest-dom
- @testing-library/react
- reports/page.tsx
- @types/node
- @types/react-dom
- vite
- vitest
- README.md
- Home.tsx
- garage/page.tsx
- useLang
- hindi-screens.test.tsx
- website.test.tsx
- PhSearchScreen.tsx
- app/app/help/page.tsx
- terms/page.tsx
- me-refresh.test.tsx
- Appointments
- Frame.tsx
- @testing-library/user-event
- first-six.test.tsx
- PartPage
- JobSummary

## God Nodes (most connected - your core abstractions)
1. `useT()` - 291 edges
2. `useCan()` - 158 edges
3. `useMe()` - 152 edges
4. `formatPaise()` - 116 edges
5. `tk()` - 82 edges
6. `ErrorNote()` - 76 edges
7. `api` - 71 edges
8. `Loading()` - 66 edges
9. `btnClass()` - 54 edges
10. `Page()` - 48 edges

## Surprising Connections (you probably didn't know these)
- `labels()` --calls--> `groupedNav()`  [EXTRACTED]
  src/__tests__/finance.test.tsx → src/lib/permissions.ts
- `Probe()` --calls--> `useMe()`  [EXTRACTED]
  src/__tests__/me-refresh.test.tsx → src/hooks/useMe.tsx
- `mount()` --calls--> `renderAs()`  [EXTRACTED]
  src/__tests__/page-guards.test.tsx → src/test/renderAs.tsx
- `english()` --calls--> `translate()`  [EXTRACTED]
  src/app/app/audit/page.tsx → src/lib/i18n.ts
- `JobPage()` --calls--> `useCan()`  [EXTRACTED]
  src/app/app/jobs/[id]/page.tsx → src/hooks/useMe.tsx

## Import Cycles
- None detected.

## Communities (101 total, 20 thin omitted)

### Community 0 - "jobflow.ts"
Cohesion: 0.22
Nodes (16): JobBillPage(), CloseJob(), MoneySplit(), toSplit(), Approval, APPROVAL_TEXT, balancePaise(), canClose() (+8 more)

### Community 1 - "groupE.ts"
Cohesion: 0.06
Nodes (59): addDays(), BookPage(), chip(), dayOf(), CustomerPrivacy(), metadata, metadata, headline() (+51 more)

### Community 2 - "api.ts"
Cohesion: 0.03
Nodes (63): AgeingReport, API_URL, ApptStatus, AttendanceRegister, AuditEntry, Bill, BillLine, BillRow (+55 more)

### Community 3 - "useCan"
Cohesion: 0.09
Nodes (40): ApptDetail(), TodayRow(), BillNew(), blank(), Catalogue(), fmtTime(), parseTime(), chip() (+32 more)

### Community 4 - "stock.test.tsx"
Cohesion: 0.10
Nodes (15): Parts(), BuyPartsPage(), Purchases(), TaxRows(), manager, mechanic, mocks, perms (+7 more)

### Community 5 - "PayView.tsx"
Cohesion: 0.15
Nodes (7): metadata, dotsLight, dotsNight, Icon(), Plate(), validUtr(), PublicBill

### Community 6 - "today/page.tsx"
Cohesion: 0.13
Nodes (21): ago(), firstName(), greeting(), hoursSince(), hText(), ICON, Need, PHONE_LABEL (+13 more)

### Community 7 - "SignupForm.tsx"
Cohesion: 0.22
Nodes (7): metadata, SignupBoard(), SignupV, Draft, DRAFT_KEY, SignupForm(), VERIFY_EMAIL_KEY

### Community 8 - "sales/page.tsx"
Cohesion: 0.13
Nodes (27): fd(), VISIT_LABEL, JobsReport(), STATUS, day(), delta(), isFullMonth(), MODE (+19 more)

### Community 9 - "PhNewJob.tsx"
Cohesion: 0.16
Nodes (16): NewJob(), initials(), QuickJob(), PartAsks(), PhoneError(), PhoneOwner(), PhoneOwnerDetails, phoneOwnerOf() (+8 more)

### Community 10 - "phone/index.tsx"
Cohesion: 0.30
Nodes (11): PH_CARD, PH_CHIP, PhChip(), PhDenied(), PhEmpty(), PhFilters(), PhSearch(), PhTitle() (+3 more)

### Community 11 - "export/page.tsx"
Cohesion: 0.10
Nodes (33): ItemKey, ITEMS, lastDay(), LEDGERS, mLong(), GstReport, creditRows(), csvBlock() (+25 more)

### Community 12 - "serverText.ts"
Cohesion: 0.22
Nodes (10): HI, HI_ERRORS, translate(), NAV_GROUPS, COMPILED, SERVER_PATTERNS, SERVER_TEXTS, Tr (+2 more)

### Community 13 - "StockPicker.tsx"
Cohesion: 0.32
Nodes (5): StockPicker(), CatRow, Part, fmtQty(), t

### Community 14 - "customers-boards.test.tsx"
Cohesion: 0.15
Nodes (11): DuplicatesPage(), saved(), GroupsPage(), CustomerPage(), mon(), csv(), ImportPage(), NewCustomer() (+3 more)

### Community 15 - "compilerOptions"
Cohesion: 0.06
Nodes (30): dom, dom.iterable, esnext, .next/dev/types/**/*.ts, next-env.d.ts, .next/types/**/*.ts, node_modules, @testing-library/jest-dom (+22 more)

### Community 16 - "SetupWizard.tsx"
Cohesion: 0.07
Nodes (46): metadata, BillingStep(), GST, GarageStep(), VEHICLES, AreaField(), BOX, Btn() (+38 more)

### Community 17 - "jobs/[id]/print/page.tsx"
Cohesion: 0.14
Nodes (15): GatePassPage(), Slip(), Card(), EstimateSummary(), More(), PrintPage(), stamp(), TERMS (+7 more)

### Community 18 - "Lookup.tsx"
Cohesion: 0.11
Nodes (19): ApptToday, FoundActions(), FoundActionsProps, LookupContext, LookupExtras, OpenJob, OwnerMismatch, STATUS (+11 more)

### Community 19 - "ui/index.tsx"
Cohesion: 0.07
Nodes (26): CELL, CODE, day(), dm(), AskAccess(), Avatar(), BTN, BTN_SIZE (+18 more)

### Community 20 - "handover/page.tsx"
Cohesion: 0.21
Nodes (10): AskReview(), Body(), day(), dMon(), HandoverPage(), PhCustomers(), LoadGate(), RailCard() (+2 more)

### Community 21 - "app/staff/page.tsx"
Cohesion: 0.11
Nodes (24): AddStaff(), ico(), StaffPage(), TONE, PlanEnded(), PlanLocked(), useIsOwner(), HI_PLANS (+16 more)

### Community 22 - "LoginForm.tsx"
Cohesion: 0.13
Nodes (17): metadata, ErrLockedBoard(), ErrLockedV, ErrWrongPasswordBoard(), ErrWrongPasswordV, LoginBoard(), LoginV, LoginForm() (+9 more)

### Community 23 - "hi.ts"
Cohesion: 0.12
Nodes (12): HI_BASE, HI_APP1, HI_APP2, HI_APP3, HI_APP4, HI_BILLS, HI_FIXES, HI_JOBS (+4 more)

### Community 24 - "jobs/[id]/page.tsx"
Cohesion: 0.15
Nodes (22): hhmm(), JobDesk(), JobPage(), logText(), STATUS_WORDS, JOB_PHOTO_LIMIT, JobPhotos(), RemoveReason() (+14 more)

### Community 25 - "session.ts"
Cohesion: 0.09
Nodes (18): metadata, SessionExpired(), metadata, ErrSessionExpiredBoard(), ErrSessionExpiredV, WelcomeBoard(), WelcomeV, StaffLoginForm() (+10 more)

### Community 26 - "dates.ts"
Cohesion: 0.18
Nodes (21): Attendance(), CHIP, CODE, LABEL, MONTH(), STATUSES, useRange(), CashBookSection() (+13 more)

### Community 27 - "AppShell.tsx"
Cohesion: 0.15
Nodes (17): metadata, More(), SUB, AppShell(), NAV_ICONS, Topbar(), can(), groupedNav() (+9 more)

### Community 28 - "appointments/new/page.tsx"
Cohesion: 0.08
Nodes (27): dt(), IC(), RANK, REASONS, ST, addDays(), Car, dayOf() (+19 more)

### Community 29 - "renderAs"
Cohesion: 0.10
Nodes (18): AskPart(), Me, meWith(), renderAs(), RenderOpts, reply(), open(), loaders (+10 more)

### Community 30 - "team2.ts"
Cohesion: 0.11
Nodes (30): MODES, Payroll(), BASIS, Tile, MODES, FOOT, H2, SEC (+22 more)

### Community 31 - "garage-profile.test.tsx"
Cohesion: 0.33
Nodes (4): perms, profile, s, t

### Community 32 - "customers/new/page.tsx"
Cohesion: 0.40
Nodes (9): FUELS, GEARS, Inner(), NO_CAR, toggle(), Lookup(), lookupKind(), lookupQuery() (+1 more)

### Community 33 - "auth/kit.tsx"
Cohesion: 0.08
Nodes (24): metadata, metadata, ErrInviteExpiredBoard(), ErrInviteExpiredV, ErrOfflineBoard(), ErrOfflineV, StaffInviteBoard(), StaffInviteV (+16 more)

### Community 34 - "useAppTour.ts"
Cohesion: 0.33
Nodes (7): AppTour(), choice(), inr(), LOW, ROLES, START, useAppTour()

### Community 35 - "tk"
Cohesion: 0.17
Nodes (20): COLORS, NotificationsDesk(), readRaw(), subscribe(), TABS, when(), RemindersPage(), PrivacySection() (+12 more)

### Community 36 - "api.contract.test.ts"
Cohesion: 0.11
Nodes (15): bill, cust, fetchMock, garage, mechanicPart, movement, part, payment (+7 more)

### Community 37 - "devDependencies"
Cohesion: 0.12
Nodes (17): eslint, eslint-config-next, devDependencies, eslint, eslint-config-next, postcss, tailwindcss, @tailwindcss/postcss (+9 more)

### Community 38 - "audit/page.tsx"
Cohesion: 0.16
Nodes (17): Audit(), byWhom(), change(), dayLabel(), english(), FIELD, ist(), KINDS (+9 more)

### Community 39 - "ResetForm.tsx"
Cohesion: 0.16
Nodes (10): metadata, metadata, ForgotPasswordBoard(), ForgotPasswordV, SetNewPasswordBoard(), SetNewPasswordV, ForgotForm(), RESET_EMAIL_KEY (+2 more)

### Community 40 - "dependencies"
Cohesion: 0.13
Nodes (15): next, dependencies, next, qrcode-generator, react, react-dom, @sentry/nextjs, @supabase/supabase-js (+7 more)

### Community 41 - "bugwave-english-and-retries.test.tsx"
Cohesion: 0.22
Nodes (10): IDEM_TTL_MS, idemDone(), idemKey(), isMoneyPost(), MONEY_POSTS, open, uuid(), loaders (+2 more)

### Community 42 - "src/app/layout.tsx"
Cohesion: 0.19
Nodes (9): bricolage, geist, geistMono, metadata, viewport, numeric(), SelectNumbers(), FORBIDDEN_EVENT (+1 more)

### Community 43 - "sentryScrub.ts"
Cohesion: 0.26
Nodes (7): onRouterTransitionStart, onRequestError, register(), privacy, scrubEvent(), scrubText(), walk()

### Community 44 - "roles-editor.test.tsx"
Cohesion: 0.17
Nodes (9): base, loaders, member, mgr, mount(), OWNER_ONLY, push, ready() (+1 more)

### Community 45 - "page-guards.test.tsx"
Cohesion: 0.20
Nodes (7): ALL_PERMISSIONS, loaders, MEMBER_CALLS, mount(), OPEN, pages, REDIRECT_ONLY

### Community 46 - "jobs/new/page.tsx"
Cohesion: 0.12
Nodes (20): CHIPS, firstOf(), FUELS, initials(), Belongings, BodyMarks(), capStrokes(), KINDS (+12 more)

### Community 47 - "i18n.ts"
Cohesion: 0.05
Nodes (113): KIND, ST, MODES, REASONS, Line, STATES, CHIP, DATES (+105 more)

### Community 48 - "nav-roles.test.tsx"
Cohesion: 0.24
Nodes (8): fileOf(), loaders, mount(), PHONE_SPLIT, PRESETS, ready(), REDIRECT_ONLY, routeOf()

### Community 49 - "package.json"
Cohesion: 0.20
Nodes (9): name, private, scripts, build, dev, lint, start, test (+1 more)

### Community 50 - "finance.test.tsx"
Cohesion: 0.25
Nodes (6): accountant, bill, labels(), manager, owner, perms

### Community 51 - "carName"
Cohesion: 0.13
Nodes (25): AllJobs(), dateIn(), pageList(), ageLabel(), amount(), BoardCard(), hhmm(), hoursSince() (+17 more)

### Community 52 - "staff/[id]/page.tsx"
Cohesion: 0.16
Nodes (20): MONEY, RoleEdit(), LINES, RoleCard(), CAL, ROWS, WD, InviteSend() (+12 more)

### Community 53 - "frontend-engineer.md"
Cohesion: 0.40
Nodes (4): Report back, Rules that are never broken, Start, Work loop

### Community 55 - "next.config.ts"
Cohesion: 0.33
Nodes (4): CSP, nextConfig, SECURITY_HEADERS, SUPABASE

### Community 56 - "useT"
Cohesion: 0.10
Nodes (37): Pill(), UpiQr(), Bills(), kindOf(), Cash(), CustomersInner(), mon(), CustomerReport() (+29 more)

### Community 58 - "vercel.json"
Cohesion: 0.40
Nodes (4): framework, git, deploymentEnabled, $schema

### Community 59 - "bills/[id]/page.tsx"
Cohesion: 0.18
Nodes (20): CreditNote(), BillPage(), money2(), STATES, BillPrint(), lineOff(), n2(), STATES (+12 more)

### Community 62 - "privacy.contract.test.ts"
Cohesion: 0.40
Nodes (3): assign, fetchMock, href()

### Community 65 - "customers.test.tsx"
Cohesion: 0.25
Nodes (6): Customers(), manager, mocks, perms, ready, row

### Community 69 - "reports/page.tsx"
Cohesion: 0.40
Nodes (5): Card, GROUPS, Who, WHO_CHIP, Permission

### Community 79 - "garage/page.tsx"
Cohesion: 0.09
Nodes (28): Form, GARAGE_KEYS, GarageSettings(), GST, GST_NOTE, GST_PREVIEW, Inv, KEEP_BLANK (+20 more)

### Community 81 - "useLang"
Cohesion: 0.40
Nodes (5): MyAccount(), LangSwitch(), read(), subscribe(), useLang()

### Community 89 - "website.test.tsx"
Cohesion: 0.17
Nodes (12): HomePage(), LD, metadata, robots(), sitemap(), Home(), PUBLIC_PAGES, SITE (+4 more)

### Community 90 - "PhSearchScreen.tsx"
Cohesion: 0.47
Nodes (5): JOB, PhSearchScreen(), raw(), Row, sub()

### Community 91 - "app/app/help/page.tsx"
Cohesion: 0.25
Nodes (9): HelpPage(), HelpCentre(), metadata, Article, ARTICLES, TOPICS, VIDEOS, whatsappHref() (+1 more)

### Community 92 - "terms/page.tsx"
Cohesion: 0.29
Nodes (8): metadata, Privacy(), metadata, Terms(), LegalPage(), Rows(), ADDRESS, PRIVACY_EMAIL

### Community 93 - "me-refresh.test.tsx"
Cohesion: 0.33
Nodes (3): ME_REFRESH_MS, Nav(), Probe()

### Community 94 - "Appointments"
Cohesion: 0.50
Nodes (5): addDays(), Appointments(), fmtDayIn(), istDay(), weekStart()

### Community 95 - "Frame.tsx"
Cohesion: 0.20
Nodes (8): body, head, siteFonts, foot, GROUPS, mark, pad, COMPANY

## Knowledge Gaps
- **482 isolated node(s):** `SUPABASE`, `CSP`, `SECURITY_HEADERS`, `nextConfig`, `name` (+477 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **20 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `useT()` connect `useT` to `jobflow.ts`, `api.ts`, `useCan`, `stock.test.tsx`, `today/page.tsx`, `sales/page.tsx`, `PhNewJob.tsx`, `phone/index.tsx`, `export/page.tsx`, `serverText.ts`, `StockPicker.tsx`, `customers-boards.test.tsx`, `SetupWizard.tsx`, `jobs/[id]/print/page.tsx`, `Lookup.tsx`, `ui/index.tsx`, `handover/page.tsx`, `app/staff/page.tsx`, `jobs/[id]/page.tsx`, `dates.ts`, `AppShell.tsx`, `appointments/new/page.tsx`, `renderAs`, `team2.ts`, `customers/new/page.tsx`, `tk`, `audit/page.tsx`, `bugwave-english-and-retries.test.tsx`, `jobs/new/page.tsx`, `i18n.ts`, `carName`, `staff/[id]/page.tsx`, `bills/[id]/page.tsx`, `reports/page.tsx`, `garage/page.tsx`, `useLang`, `hindi-screens.test.tsx`, `PhSearchScreen.tsx`, `app/app/help/page.tsx`, `Appointments`, `first-six.test.tsx`, `PartPage`?**
  _High betweenness centrality (0.141) - this node is a cross-community bridge._
- **Why does `LoginLink()` connect `Home.tsx` to `session.ts`?**
  _High betweenness centrality (0.030) - this node is a cross-community bridge._
- **Why does `useCan()` connect `useCan` to `jobflow.ts`, `stock.test.tsx`, `today/page.tsx`, `sales/page.tsx`, `PhNewJob.tsx`, `phone/index.tsx`, `export/page.tsx`, `customers-boards.test.tsx`, `jobs/[id]/print/page.tsx`, `Lookup.tsx`, `ui/index.tsx`, `handover/page.tsx`, `app/staff/page.tsx`, `jobs/[id]/page.tsx`, `dates.ts`, `AppShell.tsx`, `appointments/new/page.tsx`, `team2.ts`, `customers/new/page.tsx`, `tk`, `audit/page.tsx`, `jobs/new/page.tsx`, `i18n.ts`, `carName`, `staff/[id]/page.tsx`, `useT`, `bills/[id]/page.tsx`, `garage/page.tsx`, `PhSearchScreen.tsx`, `app/app/help/page.tsx`, `Appointments`, `PartPage`?**
  _High betweenness centrality (0.028) - this node is a cross-community bridge._
- **What connects `SUPABASE`, `CSP`, `SECURITY_HEADERS` to the rest of the system?**
  _482 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `groupE.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.058018018018018015 - nodes in this community are weakly interconnected._
- **Should `api.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.032692307692307694 - nodes in this community are weakly interconnected._
- **Should `useCan` be split into smaller, more focused modules?**
  _Cohesion score 0.09024390243902439 - nodes in this community are weakly interconnected._