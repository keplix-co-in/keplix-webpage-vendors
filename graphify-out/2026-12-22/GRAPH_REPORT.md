# Graph Report - keplix-webpage-vendors  (2026-12-22)

## Corpus Check
- 311 files · ~221,945 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 1671 nodes · 6005 edges · 88 communities (71 shown, 17 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS · INFERRED: 16 edges (avg confidence: 0.57)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `ee9d6c8c`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- quick/page.tsx
- groupE.ts
- api.ts
- useCan
- api
- bills/[id]/page.tsx
- today/page.tsx
- i18n.ts
- sales/page.tsx
- SetupWizard.tsx
- Page
- export/page.tsx
- team2.ts
- team.ts
- all/page.tsx
- compilerOptions
- util.ts
- jobs/[id]/print/page.tsx
- customers/new/page.tsx
- ui/index.tsx
- useT
- useMe.tsx
- LoginForm.tsx
- hi.ts
- CheckIn.tsx
- session.ts
- bills/page.tsx
- AppShell.tsx
- appointments/new/page.tsx
- renderAs
- roles/[id]/page.tsx
- garage/page.tsx
- steps/index.tsx
- JoinForm.tsx
- work/index.tsx
- tk
- api.contract.test.ts
- devDependencies
- audit/page.tsx
- auth/kit.tsx
- dependencies
- bugwave-english-and-retries.test.tsx
- src/app/layout.tsx
- sentryScrub.ts
- roles-editor.test.tsx
- permissions.ts
- jobs/new/page.tsx
- reports/page.tsx
- nav-roles.test.tsx
- package.json
- customers.test.tsx
- plans.ts
- appointments/page.tsx
- frontend-engineer.md
- CLAUDE.md
- privacy.contract.test.ts
- GarageHead.tsx
- jsdom
- vercel.json
- complaints/page.tsx
- udhaarMoney.contract.test.ts
- AGENTS.md
- first-six.test.tsx
- dev/page.tsx
- JobStatus
- booking/page.tsx
- @testing-library/dom
- @testing-library/jest-dom
- @testing-library/react
- @testing-library/user-event
- @types/node
- @types/react-dom
- vite
- vitest
- README.md
- Bill

## God Nodes (most connected - your core abstractions)
1. `useT()` - 288 edges
2. `useCan()` - 158 edges
3. `useMe()` - 151 edges
4. `formatPaise()` - 116 edges
5. `tk()` - 81 edges
6. `ErrorNote()` - 76 edges
7. `api` - 71 edges
8. `Loading()` - 66 edges
9. `btnClass()` - 54 edges
10. `Page()` - 48 edges

## Surprising Connections (you probably didn't know these)
- `Probe()` --calls--> `useMe()`  [EXTRACTED]
  src/__tests__/me-refresh.test.tsx → src/hooks/useMe.tsx
- `labels()` --calls--> `visibleNav()`  [EXTRACTED]
  src/__tests__/permissions.test.ts → src/lib/permissions.ts
- `Pill()` --calls--> `useT()`  [EXTRACTED]
  src/app/app/appointments/page.tsx → src/lib/i18n.ts
- `english()` --calls--> `translate()`  [EXTRACTED]
  src/app/app/audit/page.tsx → src/lib/i18n.ts
- `UpiQr()` --calls--> `useT()`  [EXTRACTED]
  src/app/app/bills/[id]/page.tsx → src/lib/i18n.ts

## Import Cycles
- None detected.

## Communities (88 total, 17 thin omitted)

### Community 0 - "quick/page.tsx"
Cohesion: 0.14
Nodes (32): JobBillPage(), ZERO, Body(), day(), dMon(), initials(), QLine, QuickJob() (+24 more)

### Community 1 - "groupE.ts"
Cohesion: 0.06
Nodes (56): addDays(), BookPage(), chip(), dayOf(), CustomerPrivacy(), metadata, metadata, headline() (+48 more)

### Community 2 - "api.ts"
Cohesion: 0.03
Nodes (64): AgeingReport, API_URL, ApptStatus, AttendanceRegister, AuditEntry, BillLine, BillsSummary, CashBook (+56 more)

### Community 3 - "useCan"
Cohesion: 0.11
Nodes (46): CreditNote(), MODES, REASONS, BillNew(), blank(), Cash(), CustomerStatement(), d8() (+38 more)

### Community 4 - "api"
Cohesion: 0.06
Nodes (50): Catalogue(), fmtTime(), parseTime(), TYPES, isLow(), Parts(), Stock(), BuyParts() (+42 more)

### Community 5 - "bills/[id]/page.tsx"
Cohesion: 0.06
Nodes (41): BillPage(), money2(), STATES, UpiQr(), BillPrint(), lineOff(), n2(), STATES (+33 more)

### Community 6 - "today/page.tsx"
Cohesion: 0.11
Nodes (29): ageLabel(), amount(), BoardCard(), hhmm(), hoursSince(), initials(), Jobs(), waitingLong() (+21 more)

### Community 7 - "i18n.ts"
Cohesion: 0.20
Nodes (14): BASIS, SettingsHome(), Tile, FOOT, H2, SEC, SettingsPage(), SUB (+6 more)

### Community 8 - "sales/page.tsx"
Cohesion: 0.15
Nodes (26): fd(), VISIT_LABEL, JobsReport(), STATUS, day(), delta(), isFullMonth(), MODE (+18 more)

### Community 9 - "SetupWizard.tsx"
Cohesion: 0.10
Nodes (32): metadata, msgOf(), BillingStep(), GST, GarageStep(), VEHICLES, AreaField(), Btn() (+24 more)

### Community 10 - "Page"
Cohesion: 0.09
Nodes (39): COMPANY, DuplicatesPage(), ROWS, saved(), G, GroupsPage(), csv(), FIELDS (+31 more)

### Community 11 - "export/page.tsx"
Cohesion: 0.11
Nodes (33): ExportForCa(), ItemKey, ITEMS, lastDay(), LEDGERS, mLong(), GstReport, creditRows() (+25 more)

### Community 12 - "team2.ts"
Cohesion: 0.08
Nodes (28): MODES, CELL, CODE, day(), dm(), Team(), MODES, StaffAdvance() (+20 more)

### Community 13 - "team.ts"
Cohesion: 0.09
Nodes (33): CAL, ROWS, WD, AddStaff(), ico(), StaffPage(), TONE, InviteSend() (+25 more)

### Community 14 - "all/page.tsx"
Cohesion: 0.20
Nodes (11): AllJobs(), dateIn(), pageList(), PAY_LABEL, PAY_TONE, STATUSES, View, FILTER_INPUT (+3 more)

### Community 15 - "compilerOptions"
Cohesion: 0.06
Nodes (30): dom, dom.iterable, esnext, .next/dev/types/**/*.ts, next-env.d.ts, .next/types/**/*.ts, node_modules, @testing-library/jest-dom (+22 more)

### Community 16 - "util.ts"
Cohesion: 0.12
Nodes (21): MyAccount(), BOX, Choice(), TimingsStep(), Day, DAY_KEYS, DAY_NAMES, DayKey (+13 more)

### Community 17 - "jobs/[id]/print/page.tsx"
Cohesion: 0.12
Nodes (25): Slip(), hhmm(), JobDesk(), logText(), Card(), EstimateSummary(), PrintPage(), stamp() (+17 more)

### Community 18 - "customers/new/page.tsx"
Cohesion: 0.09
Nodes (31): FUELS, GEARS, Inner(), NO_CAR, toggle(), ApptToday, FoundActions(), FoundActionsProps (+23 more)

### Community 19 - "ui/index.tsx"
Cohesion: 0.07
Nodes (21): AskAccess(), BTN, BTN_SIZE, BtnVariant, Chip, Col, ErrorNote(), friendly() (+13 more)

### Community 20 - "useT"
Cohesion: 0.17
Nodes (20): CheckInPage(), AskReview(), STATUS_WORDS, WorkDoneActions(), AskPart(), Belongings, ItemCard(), PartAsks() (+12 more)

### Community 21 - "useMe.tsx"
Cohesion: 0.12
Nodes (24): CustomerPage(), mon(), TABS, CustomersInner(), mon(), HandoverPage(), Group(), STATUS_CHIP (+16 more)

### Community 22 - "LoginForm.tsx"
Cohesion: 0.13
Nodes (17): metadata, ErrLockedBoard(), ErrLockedV, ErrWrongPasswordBoard(), ErrWrongPasswordV, LoginBoard(), LoginV, LoginForm() (+9 more)

### Community 23 - "hi.ts"
Cohesion: 0.12
Nodes (12): HI_BASE, HI_APP1, HI_APP2, HI_APP3, HI_APP4, HI_BILLS, HI_FIXES, HI_JOBS (+4 more)

### Community 24 - "CheckIn.tsx"
Cohesion: 0.16
Nodes (14): BodyMarks(), capStrokes(), KINDS, Mark, nearestPart(), PARTS, PHOTO_SLOTS, PhotoSlots() (+6 more)

### Community 25 - "session.ts"
Cohesion: 0.09
Nodes (19): metadata, metadata, SessionExpired(), ErrSessionExpiredBoard(), ErrSessionExpiredV, WelcomeBoard(), WelcomeV, Phone() (+11 more)

### Community 26 - "bills/page.tsx"
Cohesion: 0.14
Nodes (24): Attendance(), CHIP, CODE, LABEL, MONTH(), STATUSES, Bills(), CHIP (+16 more)

### Community 27 - "AppShell.tsx"
Cohesion: 0.14
Nodes (14): metadata, More(), SUB, AppShell(), NAV_ICONS, Topbar(), ME_REFRESH_MS, can() (+6 more)

### Community 28 - "appointments/new/page.tsx"
Cohesion: 0.12
Nodes (22): ApptDetail(), dt(), IC(), RANK, REASONS, ST, addDays(), Car (+14 more)

### Community 29 - "renderAs"
Cohesion: 0.09
Nodes (19): Customers(), Me, meWith(), renderAs(), RenderOpts, reply(), open(), loaders (+11 more)

### Community 30 - "roles/[id]/page.tsx"
Cohesion: 0.22
Nodes (13): MONEY, RoleEdit(), LINES, RoleCard(), Roles(), Switch(), LinkButton(), Select() (+5 more)

### Community 31 - "garage/page.tsx"
Cohesion: 0.12
Nodes (17): Form, GARAGE_KEYS, GarageSettings(), GST, GST_NOTE, GST_PREVIEW, Inv, KEEP_BLANK (+9 more)

### Community 32 - "steps/index.tsx"
Cohesion: 0.19
Nodes (11): JOB_PHOTO_LIMIT, JobPhotos(), ICON, JobColumns(), JobSteps(), noSub(), PhotoPick(), RailCard() (+3 more)

### Community 33 - "JoinForm.tsx"
Cohesion: 0.15
Nodes (10): metadata, ErrInviteExpiredBoard(), ErrInviteExpiredV, StaffInviteBoard(), StaffInviteV, CAPS, JoinForm(), OTHER (+2 more)

### Community 34 - "work/index.tsx"
Cohesion: 0.20
Nodes (11): Line, STATES, ASIDE_CARD, BtnKind, CheckRow(), CHIP_TONES, FORM_ASIDE, FORM_COLS (+3 more)

### Community 35 - "tk"
Cohesion: 0.11
Nodes (31): COLORS, NotificationsDesk(), readRaw(), subscribe(), TABS, when(), PH_CARD, PH_CHIP (+23 more)

### Community 36 - "api.contract.test.ts"
Cohesion: 0.11
Nodes (15): bill, cust, fetchMock, garage, mechanicPart, movement, part, payment (+7 more)

### Community 37 - "devDependencies"
Cohesion: 0.12
Nodes (17): eslint, eslint-config-next, devDependencies, eslint, eslint-config-next, postcss, tailwindcss, @tailwindcss/postcss (+9 more)

### Community 38 - "audit/page.tsx"
Cohesion: 0.18
Nodes (16): Audit(), byWhom(), change(), dayLabel(), english(), FIELD, ist(), KINDS (+8 more)

### Community 39 - "auth/kit.tsx"
Cohesion: 0.07
Nodes (29): metadata, metadata, metadata, metadata, ErrOfflineBoard(), ErrOfflineV, ForgotPasswordBoard(), ForgotPasswordV (+21 more)

### Community 40 - "dependencies"
Cohesion: 0.13
Nodes (15): next, dependencies, next, qrcode-generator, react, react-dom, @sentry/nextjs, @supabase/supabase-js (+7 more)

### Community 41 - "bugwave-english-and-retries.test.tsx"
Cohesion: 0.20
Nodes (12): usePrintInEnglish(), IDEM_TTL_MS, idemDone(), idemKey(), isMoneyPost(), MONEY_POSTS, open, uuid() (+4 more)

### Community 42 - "src/app/layout.tsx"
Cohesion: 0.19
Nodes (9): bricolage, geist, geistMono, metadata, viewport, numeric(), SelectNumbers(), FORBIDDEN_EVENT (+1 more)

### Community 43 - "sentryScrub.ts"
Cohesion: 0.26
Nodes (7): onRouterTransitionStart, onRequestError, register(), privacy, scrubEvent(), scrubText(), walk()

### Community 44 - "roles-editor.test.tsx"
Cohesion: 0.17
Nodes (9): base, loaders, member, mgr, mount(), OWNER_ONLY, push, ready() (+1 more)

### Community 45 - "permissions.ts"
Cohesion: 0.11
Nodes (17): HI, translate(), ALL_PERMISSIONS, NAV, NAV_GROUPS, NavGroup, NavItem, loaders (+9 more)

### Community 46 - "jobs/new/page.tsx"
Cohesion: 0.15
Nodes (18): CHIPS, firstOf(), FUELS, initials(), NewJob(), JobTypeTabs(), PhoneError(), PhoneOwner() (+10 more)

### Community 47 - "reports/page.tsx"
Cohesion: 0.20
Nodes (9): Card, GROUPS, Reports(), Who, WHO_CHIP, Permission, kind, mocks (+1 more)

### Community 48 - "nav-roles.test.tsx"
Cohesion: 0.24
Nodes (8): fileOf(), loaders, mount(), PHONE_SPLIT, PRESETS, ready(), REDIRECT_ONLY, routeOf()

### Community 49 - "package.json"
Cohesion: 0.20
Nodes (9): name, private, scripts, build, dev, lint, start, test (+1 more)

### Community 50 - "customers.test.tsx"
Cohesion: 0.12
Nodes (13): NewCustomer(), groupedNav(), manager, mocks, perms, ready, row, accountant (+5 more)

### Community 51 - "plans.ts"
Cohesion: 0.29
Nodes (8): PlanLocked(), HI_PLANS, Module, MODULE_LABEL, PAGES, planFor(), FREE, FULL

### Community 52 - "appointments/page.tsx"
Cohesion: 0.08
Nodes (24): addDays(), Appointments(), fmtDayIn(), istDay(), KIND, Pill(), ST, TodayRow() (+16 more)

### Community 53 - "frontend-engineer.md"
Cohesion: 0.40
Nodes (4): Report back, Rules that are never broken, Start, Work loop

### Community 55 - "privacy.contract.test.ts"
Cohesion: 0.40
Nodes (3): assign, fetchMock, href()

### Community 58 - "vercel.json"
Cohesion: 0.40
Nodes (4): framework, git, deploymentEnabled, $schema

### Community 59 - "complaints/page.tsx"
Cohesion: 0.28
Nodes (8): chip(), ComplaintsPage(), day(), Row, Status, TABS, FIELD_TEXTAREA, TABLE_HEAD

### Community 62 - "first-six.test.tsx"
Cohesion: 0.22
Nodes (5): CSP, nextConfig, SECURITY_HEADERS, SUPABASE, BillsPage()

### Community 65 - "booking/page.tsx"
Cohesion: 0.29
Nodes (3): BookingSettingsPage(), DAYS, BookingSettings

## Knowledge Gaps
- **465 isolated node(s):** `BASIS`, `metadata`, `SUPABASE`, `CSP`, `SECURITY_HEADERS` (+460 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **17 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `useT()` connect `useT` to `quick/page.tsx`, `useCan`, `api`, `bills/[id]/page.tsx`, `today/page.tsx`, `i18n.ts`, `sales/page.tsx`, `SetupWizard.tsx`, `Page`, `export/page.tsx`, `team2.ts`, `team.ts`, `all/page.tsx`, `util.ts`, `jobs/[id]/print/page.tsx`, `customers/new/page.tsx`, `ui/index.tsx`, `useMe.tsx`, `CheckIn.tsx`, `bills/page.tsx`, `AppShell.tsx`, `appointments/new/page.tsx`, `roles/[id]/page.tsx`, `garage/page.tsx`, `steps/index.tsx`, `work/index.tsx`, `tk`, `audit/page.tsx`, `bugwave-english-and-retries.test.tsx`, `permissions.ts`, `jobs/new/page.tsx`, `reports/page.tsx`, `plans.ts`, `appointments/page.tsx`, `complaints/page.tsx`, `booking/page.tsx`?**
  _High betweenness centrality (0.139) - this node is a cross-community bridge._
- **Why does `useMe()` connect `useCan` to `quick/page.tsx`, `api`, `bills/[id]/page.tsx`, `today/page.tsx`, `i18n.ts`, `sales/page.tsx`, `Page`, `export/page.tsx`, `team2.ts`, `team.ts`, `all/page.tsx`, `util.ts`, `jobs/[id]/print/page.tsx`, `customers/new/page.tsx`, `useT`, `useMe.tsx`, `bills/page.tsx`, `AppShell.tsx`, `appointments/new/page.tsx`, `roles/[id]/page.tsx`, `garage/page.tsx`, `work/index.tsx`, `audit/page.tsx`, `jobs/new/page.tsx`, `reports/page.tsx`, `appointments/page.tsx`, `complaints/page.tsx`, `booking/page.tsx`?**
  _High betweenness centrality (0.033) - this node is a cross-community bridge._
- **Why does `tk()` connect `tk` to `quick/page.tsx`, `useCan`, `api`, `today/page.tsx`, `i18n.ts`, `sales/page.tsx`, `SetupWizard.tsx`, `Page`, `export/page.tsx`, `team2.ts`, `team.ts`, `all/page.tsx`, `util.ts`, `jobs/[id]/print/page.tsx`, `customers/new/page.tsx`, `ui/index.tsx`, `useT`, `useMe.tsx`, `CheckIn.tsx`, `bills/page.tsx`, `AppShell.tsx`, `appointments/new/page.tsx`, `roles/[id]/page.tsx`, `work/index.tsx`, `audit/page.tsx`, `jobs/new/page.tsx`, `reports/page.tsx`, `plans.ts`, `appointments/page.tsx`, `complaints/page.tsx`, `booking/page.tsx`?**
  _High betweenness centrality (0.030) - this node is a cross-community bridge._
- **What connects `BASIS`, `metadata`, `SUPABASE` to the rest of the system?**
  _465 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `quick/page.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.14285714285714285 - nodes in this community are weakly interconnected._
- **Should `groupE.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.060641627543035995 - nodes in this community are weakly interconnected._
- **Should `api.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.03221153846153846 - nodes in this community are weakly interconnected._