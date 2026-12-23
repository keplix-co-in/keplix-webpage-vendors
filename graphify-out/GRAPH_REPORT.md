# Graph Report - keplix-webpage-vendors  (2026-12-23)

## Corpus Check
- 325 files · ~244,109 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 1739 nodes · 6003 edges · 105 communities (84 shown, 21 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS · INFERRED: 16 edges (avg confidence: 0.57)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `5d011238`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- work/index.tsx
- groupE.ts
- api.ts
- PartPage.tsx
- stock.test.tsx
- PayView.tsx
- today/page.tsx
- session.ts
- sales/page.tsx
- PhNewJob.tsx
- phone/index.tsx
- export/page.tsx
- i18n.ts
- StockPicker.tsx
- Page
- compilerOptions
- SetupWizard.tsx
- handover/page.tsx
- customers/new/page.tsx
- ui/index.tsx
- staff/[id]/page.tsx
- AppShell.tsx
- LoginForm.tsx
- hi.ts
- jobs/[id]/page.tsx
- ApiError
- dates.ts
- permissions.ts
- appointments/new/page.tsx
- renderAs
- team2.ts
- MoneySplit
- data/page.tsx
- auth/kit.tsx
- useAppTour.ts
- formatPaise
- api.contract.test.ts
- devDependencies
- team.ts
- ResetForm.tsx
- dependencies
- bugwave-english-and-retries.test.tsx
- src/app/layout.tsx
- sentryScrub.ts
- roles-editor.test.tsx
- page-guards.test.tsx
- jobs/new/page.tsx
- Loading
- nav-roles.test.tsx
- package.json
- finance.test.tsx
- carName
- tk
- frontend-engineer.md
- CLAUDE.md
- next.config.ts
- useCan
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
- TimingsStep.tsx
- useT
- website.test.tsx
- JoinForm.tsx
- app/app/help/page.tsx
- terms/page.tsx
- bills/page.tsx
- btnClass
- Frame.tsx
- @testing-library/user-event
- all/page.tsx
- found-actions.test.tsx
- JobSummary
- booking/page.tsx
- Bill
- JobKindSplit
- UdhaarCustomer

## God Nodes (most connected - your core abstractions)
1. `useT()` - 254 edges
2. `useCan()` - 143 edges
3. `useMe()` - 135 edges
4. `formatPaise()` - 105 edges
5. `tk()` - 82 edges
6. `ErrorNote()` - 75 edges
7. `api` - 71 edges
8. `Loading()` - 65 edges
9. `btnClass()` - 53 edges
10. `Page()` - 48 edges

## Surprising Connections (you probably didn't know these)
- `Probe()` --calls--> `useMe()`  [EXTRACTED]
  src/__tests__/me-refresh.test.tsx → src/hooks/useMe.tsx
- `mount()` --calls--> `renderAs()`  [EXTRACTED]
  src/__tests__/page-guards.test.tsx → src/test/renderAs.tsx
- `UpiQr()` --calls--> `useT()`  [EXTRACTED]
  src/app/app/bills/[id]/page.tsx → src/lib/i18n.ts
- `JobPage()` --calls--> `useCan()`  [EXTRACTED]
  src/app/app/jobs/[id]/page.tsx → src/hooks/useMe.tsx
- `QuickJob()` --indirect_call--> `canTakeJobs()`  [INFERRED]
  src/app/app/jobs/quick/page.tsx → src/lib/staff.ts

## Import Cycles
- None detected.

## Communities (105 total, 21 thin omitted)

### Community 0 - "work/index.tsx"
Cohesion: 0.14
Nodes (24): MODES, REASONS, Line, STATES, ZERO, QLine, ZERO, ZERO (+16 more)

### Community 1 - "groupE.ts"
Cohesion: 0.06
Nodes (57): addDays(), BookPage(), chip(), dayOf(), CustomerPrivacy(), metadata, metadata, headline() (+49 more)

### Community 2 - "api.ts"
Cohesion: 0.03
Nodes (61): AgeingReport, API_URL, ApptStatus, AttendanceRegister, AuditEntry, BillLine, BillsSummary, CashBook (+53 more)

### Community 3 - "PartPage.tsx"
Cohesion: 0.11
Nodes (24): isLow(), Stock(), BuyParts(), BuyPartsPage(), Line, Pay, Purchases(), Suppliers() (+16 more)

### Community 4 - "stock.test.tsx"
Cohesion: 0.12
Nodes (13): Parts(), TaxRows(), manager, mechanic, mocks, perms, accountant, base (+5 more)

### Community 5 - "PayView.tsx"
Cohesion: 0.15
Nodes (7): metadata, dotsLight, dotsNight, Icon(), Plate(), validUtr(), PublicBill

### Community 6 - "today/page.tsx"
Cohesion: 0.09
Nodes (30): ageLabel(), amount(), BoardCard(), hhmm(), hoursSince(), initials(), Jobs(), waitingLong() (+22 more)

### Community 7 - "session.ts"
Cohesion: 0.15
Nodes (12): metadata, SignupBoard(), SignupV, Draft, DRAFT_KEY, SignupForm(), DEVICE_KEYS, getToken() (+4 more)

### Community 8 - "sales/page.tsx"
Cohesion: 0.15
Nodes (26): CustomerReport(), fd(), VISIT_LABEL, JobsReport(), STATUS, day(), delta(), isFullMonth() (+18 more)

### Community 9 - "PhNewJob.tsx"
Cohesion: 0.24
Nodes (13): initials(), QuickJob(), PhoneError(), PhoneOwner(), PhoneOwnerDetails, phoneOwnerOf(), COMPLAINTS, PhNewJob() (+5 more)

### Community 10 - "phone/index.tsx"
Cohesion: 0.17
Nodes (18): PH_CARD, PH_CHIP, PhChip(), PhDenied(), PhEmpty(), PhFilters(), PhSearch(), PhTitle() (+10 more)

### Community 11 - "export/page.tsx"
Cohesion: 0.10
Nodes (33): ItemKey, ITEMS, lastDay(), LEDGERS, mLong(), GstReport, creditRows(), csvBlock() (+25 more)

### Community 12 - "i18n.ts"
Cohesion: 0.18
Nodes (16): RANK, REASONS, ST, TYPES, METHODS, KINDS, ST, QUICK (+8 more)

### Community 13 - "StockPicker.tsx"
Cohesion: 0.33
Nodes (4): StockPicker(), CatRow, Part, t

### Community 14 - "Page"
Cohesion: 0.14
Nodes (17): KIND, ST, B, STATUS_CHIP, LOAD, WHY, PhoneSplit(), Phone() (+9 more)

### Community 15 - "compilerOptions"
Cohesion: 0.06
Nodes (30): dom, dom.iterable, esnext, .next/dev/types/**/*.ts, next-env.d.ts, .next/types/**/*.ts, node_modules, @testing-library/jest-dom (+22 more)

### Community 16 - "SetupWizard.tsx"
Cohesion: 0.12
Nodes (28): BillingStep(), GST, GarageStep(), VEHICLES, AreaField(), Btn(), Foot(), primaryLink (+20 more)

### Community 17 - "handover/page.tsx"
Cohesion: 0.10
Nodes (21): Card(), stamp(), TERMS, CloseJob(), JOB_PHOTO_LIMIT, JobPhotos(), Ico(), ICON (+13 more)

### Community 18 - "customers/new/page.tsx"
Cohesion: 0.14
Nodes (22): FUELS, GEARS, Inner(), NO_CAR, toggle(), ApptToday, FoundActions(), FoundActionsProps (+14 more)

### Community 19 - "ui/index.tsx"
Cohesion: 0.10
Nodes (14): AskAccess(), BTN, BTN_SIZE, BtnVariant, Chip, Col, Money(), refOf() (+6 more)

### Community 20 - "staff/[id]/page.tsx"
Cohesion: 0.11
Nodes (24): CAL, ROWS, WD, AddStaff(), ico(), StaffPage(), TONE, InviteSend() (+16 more)

### Community 21 - "AppShell.tsx"
Cohesion: 0.11
Nodes (20): metadata, More(), SUB, AppShell(), NAV_ICONS, PlanEnded(), PlanLocked(), Topbar() (+12 more)

### Community 22 - "LoginForm.tsx"
Cohesion: 0.13
Nodes (17): metadata, ErrLockedBoard(), ErrLockedV, ErrWrongPasswordBoard(), ErrWrongPasswordV, LoginBoard(), LoginV, LoginForm() (+9 more)

### Community 23 - "hi.ts"
Cohesion: 0.05
Nodes (39): COLORS, NotificationsDesk(), readRaw(), subscribe(), TABS, when(), RemindersPage(), PrivacySection() (+31 more)

### Community 24 - "jobs/[id]/page.tsx"
Cohesion: 0.11
Nodes (26): BillsPage(), JobBillPage(), hhmm(), JobDesk(), JobPage(), logText(), STATUS_WORDS, PartAsks() (+18 more)

### Community 25 - "ApiError"
Cohesion: 0.14
Nodes (9): metadata, metadata, WelcomeBoard(), WelcomeV, StaffLoginForm(), StaffScene(), LABELS, Landing() (+1 more)

### Community 26 - "dates.ts"
Cohesion: 0.22
Nodes (18): Attendance(), CHIP, CODE, LABEL, MONTH(), STATUSES, useRange(), CashBookSection() (+10 more)

### Community 27 - "permissions.ts"
Cohesion: 0.17
Nodes (12): ME_REFRESH_MS, can(), NAV, NAV_GROUPS, NavGroup, NavItem, visibleNav(), Nav() (+4 more)

### Community 28 - "appointments/new/page.tsx"
Cohesion: 0.13
Nodes (18): addDays(), Car, dayOf(), NewAppointmentPage(), pick(), places(), Who, GroupMembers() (+10 more)

### Community 29 - "renderAs"
Cohesion: 0.10
Nodes (18): AskPart(), Me, meWith(), renderAs(), RenderOpts, reply(), open(), loaders (+10 more)

### Community 30 - "team2.ts"
Cohesion: 0.08
Nodes (27): MODES, Payroll(), CELL, CODE, day(), dm(), Team(), MODES (+19 more)

### Community 31 - "MoneySplit"
Cohesion: 0.19
Nodes (12): Body(), day(), dMon(), MoneySplit(), balancePaise(), MONEY_LINE(), rupees(), settled() (+4 more)

### Community 32 - "data/page.tsx"
Cohesion: 0.23
Nodes (12): BASIS, Tile, FOOT, H2, SEC, SettingsPage(), SUB, useSection() (+4 more)

### Community 33 - "auth/kit.tsx"
Cohesion: 0.12
Nodes (16): SessionExpired(), metadata, ErrOfflineBoard(), ErrOfflineV, ErrSessionExpiredBoard(), ErrSessionExpiredV, VerifyBoard(), VerifyV (+8 more)

### Community 34 - "useAppTour.ts"
Cohesion: 0.33
Nodes (7): AppTour(), choice(), inr(), LOW, ROLES, START, useAppTour()

### Community 35 - "formatPaise"
Cohesion: 0.18
Nodes (17): CreditNote(), BillNew(), blank(), Cash(), Catalogue(), fmtTime(), parseTime(), AgeingReport() (+9 more)

### Community 36 - "api.contract.test.ts"
Cohesion: 0.11
Nodes (15): bill, cust, fetchMock, garage, mechanicPart, movement, part, payment (+7 more)

### Community 37 - "devDependencies"
Cohesion: 0.12
Nodes (17): eslint, eslint-config-next, devDependencies, eslint, eslint-config-next, postcss, tailwindcss, @tailwindcss/postcss (+9 more)

### Community 38 - "team.ts"
Cohesion: 0.09
Nodes (31): Audit(), byWhom(), change(), dayLabel(), english(), FIELD, ist(), KINDS (+23 more)

### Community 39 - "ResetForm.tsx"
Cohesion: 0.15
Nodes (11): metadata, metadata, ForgotPasswordBoard(), ForgotPasswordV, SetNewPasswordBoard(), SetNewPasswordV, ForgotForm(), RESET_EMAIL_KEY (+3 more)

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
Cohesion: 0.13
Nodes (20): CHIPS, firstOf(), FUELS, initials(), NewJob(), Belongings, BodyMarks(), capStrokes() (+12 more)

### Community 47 - "Loading"
Cohesion: 0.10
Nodes (37): Row, Status, TABS, COMPANY, ROWS, G, TABS, csv() (+29 more)

### Community 48 - "nav-roles.test.tsx"
Cohesion: 0.24
Nodes (8): fileOf(), loaders, mount(), PHONE_SPLIT, PRESETS, ready(), REDIRECT_ONLY, routeOf()

### Community 49 - "package.json"
Cohesion: 0.20
Nodes (9): name, private, scripts, build, dev, lint, start, test (+1 more)

### Community 50 - "finance.test.tsx"
Cohesion: 0.25
Nodes (7): groupedNav(), accountant, bill, labels(), manager, owner, perms

### Community 51 - "carName"
Cohesion: 0.23
Nodes (11): Slip(), fmt(), initials(), JobTile(), loadOf(), Workload(), GarageHead(), StepHeader() (+3 more)

### Community 52 - "tk"
Cohesion: 0.27
Nodes (12): MONEY, RoleEdit(), LINES, RoleCard(), Roles(), Switch(), tk(), KNOWN (+4 more)

### Community 53 - "frontend-engineer.md"
Cohesion: 0.40
Nodes (4): Report back, Rules that are never broken, Start, Work loop

### Community 55 - "next.config.ts"
Cohesion: 0.33
Nodes (4): CSP, nextConfig, SECURITY_HEADERS, SUPABASE

### Community 56 - "useCan"
Cohesion: 0.10
Nodes (35): Bills(), kindOf(), DuplicatesPage(), saved(), GroupsPage(), CustomerPage(), mon(), CustomerStatement() (+27 more)

### Community 58 - "vercel.json"
Cohesion: 0.40
Nodes (4): framework, git, deploymentEnabled, $schema

### Community 59 - "bills/[id]/page.tsx"
Cohesion: 0.12
Nodes (27): BillPage(), money2(), STATES, UpiQr(), BillPrint(), lineOff(), n2(), STATES (+19 more)

### Community 62 - "privacy.contract.test.ts"
Cohesion: 0.40
Nodes (3): assign, fetchMock, href()

### Community 65 - "customers.test.tsx"
Cohesion: 0.25
Nodes (6): Customers(), manager, mocks, perms, ready, row

### Community 69 - "reports/page.tsx"
Cohesion: 0.20
Nodes (8): Card, GROUPS, Who, WHO_CHIP, Permission, kind, mocks, perms

### Community 79 - "garage/page.tsx"
Cohesion: 0.16
Nodes (14): Form, GARAGE_KEYS, GarageSettings(), GST, GST_NOTE, GST_PREVIEW, Inv, KEEP_BLANK (+6 more)

### Community 81 - "TimingsStep.tsx"
Cohesion: 0.11
Nodes (22): metadata, BOX, Choice(), TimingsStep(), Day, DAY_KEYS, DAY_NAMES, DayKey (+14 more)

### Community 82 - "useT"
Cohesion: 0.14
Nodes (15): Pill(), chip(), ComplaintsPage(), day(), CheckInPage(), Group(), ItemCard(), JobTypeTabs() (+7 more)

### Community 89 - "website.test.tsx"
Cohesion: 0.17
Nodes (12): HomePage(), LD, metadata, robots(), sitemap(), Home(), PUBLIC_PAGES, SITE (+4 more)

### Community 90 - "JoinForm.tsx"
Cohesion: 0.14
Nodes (11): metadata, ErrInviteExpiredBoard(), ErrInviteExpiredV, StaffInviteBoard(), StaffInviteV, CAPS, JoinForm(), OTHER (+3 more)

### Community 91 - "app/app/help/page.tsx"
Cohesion: 0.25
Nodes (9): HelpPage(), HelpCentre(), metadata, Article, ARTICLES, TOPICS, VIDEOS, whatsappHref() (+1 more)

### Community 92 - "terms/page.tsx"
Cohesion: 0.29
Nodes (8): metadata, Privacy(), metadata, Terms(), LegalPage(), Rows(), ADDRESS, PRIVACY_EMAIL

### Community 93 - "bills/page.tsx"
Cohesion: 0.14
Nodes (12): CHIP, DATES, MODE, Tab, View, agoText(), BUCKET_COLOR, SCHED (+4 more)

### Community 94 - "btnClass"
Cohesion: 0.15
Nodes (15): ApptDetail(), dt(), IC(), addDays(), Appointments(), fmtDayIn(), istDay(), TodayRow() (+7 more)

### Community 95 - "Frame.tsx"
Cohesion: 0.20
Nodes (8): body, head, siteFonts, foot, GROUPS, mark, pad, COMPANY

### Community 97 - "all/page.tsx"
Cohesion: 0.24
Nodes (9): AllJobs(), dateIn(), pageList(), PAY_LABEL, PAY_TONE, STATUSES, View, FILTER_INPUT (+1 more)

### Community 98 - "found-actions.test.tsx"
Cohesion: 0.22
Nodes (6): LookupState, actions, car, owner, push, who

## Knowledge Gaps
- **482 isolated node(s):** `SAME_IN_HINDI`, `STATES`, `FIELDS`, `GUESS`, `TERMS` (+477 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **21 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `useT()` connect `useT` to `work/index.tsx`, `PartPage.tsx`, `today/page.tsx`, `sales/page.tsx`, `PhNewJob.tsx`, `phone/index.tsx`, `export/page.tsx`, `i18n.ts`, `StockPicker.tsx`, `Page`, `SetupWizard.tsx`, `handover/page.tsx`, `customers/new/page.tsx`, `ui/index.tsx`, `staff/[id]/page.tsx`, `AppShell.tsx`, `hi.ts`, `jobs/[id]/page.tsx`, `dates.ts`, `appointments/new/page.tsx`, `renderAs`, `team2.ts`, `MoneySplit`, `data/page.tsx`, `formatPaise`, `team.ts`, `bugwave-english-and-retries.test.tsx`, `jobs/new/page.tsx`, `Loading`, `carName`, `tk`, `useCan`, `bills/[id]/page.tsx`, `reports/page.tsx`, `garage/page.tsx`, `TimingsStep.tsx`, `app/app/help/page.tsx`, `bills/page.tsx`, `btnClass`, `all/page.tsx`, `booking/page.tsx`?**
  _High betweenness centrality (0.105) - this node is a cross-community bridge._
- **Why does `useMe()` connect `useCan` to `work/index.tsx`, `PartPage.tsx`, `today/page.tsx`, `sales/page.tsx`, `PhNewJob.tsx`, `export/page.tsx`, `i18n.ts`, `Page`, `handover/page.tsx`, `customers/new/page.tsx`, `staff/[id]/page.tsx`, `AppShell.tsx`, `jobs/[id]/page.tsx`, `dates.ts`, `permissions.ts`, `appointments/new/page.tsx`, `team2.ts`, `MoneySplit`, `data/page.tsx`, `formatPaise`, `team.ts`, `jobs/new/page.tsx`, `Loading`, `carName`, `tk`, `bills/[id]/page.tsx`, `reports/page.tsx`, `garage/page.tsx`, `useT`, `bills/page.tsx`, `btnClass`, `all/page.tsx`, `booking/page.tsx`?**
  _High betweenness centrality (0.034) - this node is a cross-community bridge._
- **Why does `api` connect `i18n.ts` to `work/index.tsx`, `api.ts`, `PartPage.tsx`, `PayView.tsx`, `today/page.tsx`, `sales/page.tsx`, `PhNewJob.tsx`, `phone/index.tsx`, `export/page.tsx`, `StockPicker.tsx`, `Page`, `SetupWizard.tsx`, `handover/page.tsx`, `customers/new/page.tsx`, `staff/[id]/page.tsx`, `AppShell.tsx`, `hi.ts`, `jobs/[id]/page.tsx`, `ApiError`, `appointments/new/page.tsx`, `data/page.tsx`, `api.contract.test.ts`, `jobs/new/page.tsx`, `Loading`, `tk`, `bills/[id]/page.tsx`, `udhaarMoney.contract.test.ts`, `JoinForm.tsx`, `bills/page.tsx`, `all/page.tsx`, `found-actions.test.tsx`, `booking/page.tsx`?**
  _High betweenness centrality (0.027) - this node is a cross-community bridge._
- **What connects `SAME_IN_HINDI`, `STATES`, `FIELDS` to the rest of the system?**
  _482 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `work/index.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.1361344537815126 - nodes in this community are weakly interconnected._
- **Should `groupE.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.061971830985915494 - nodes in this community are weakly interconnected._
- **Should `api.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.03225806451612903 - nodes in this community are weakly interconnected._