# Graph Report - keplix-webpage-vendors  (2026-12-04)

## Corpus Check
- 199 files · ~97,549 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 811 nodes · 2337 edges · 41 communities (27 shown, 14 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 18 edges (avg confidence: 0.78)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `7f6b8077`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- useToast
- Toast.jsx
- RouteFallback.jsx
- validate
- completion/page.jsx
- dependencies
- (portal)/documents/page.jsx
- AuthContext.jsx
- renderSocialCard
- servicePricing.js
- hooks.mjs
- maintenance.js
- next.config.mjs
- keplix-webpage-vendors
- Confirmation.jsx
- route.js
- welcome/layout.js
- done/layout.js
- forgot-password/layout.js
- reset-password/layout.js
- sign-in/layout.js
- sign-up/layout.js
- otp/layout.js
- verified/layout.js
- dev/layout.js
- compilerOptions
- csp.js
- AGENTS.md
- eslint.config.mjs
- postcss.config.mjs
- profile/page.jsx
- AlertSettings.jsx
- mockSupabase.mjs
- mockApi.mjs
- plans/page.jsx
- (portal)/layout.jsx

## God Nodes (most connected - your core abstractions)
1. `usePortalHeader()` - 57 edges
2. `useToast()` - 47 edges
3. `useAuth()` - 45 edges
4. `validate()` - 41 edges
5. `Button()` - 37 edges
6. `formatMoney()` - 33 edges
7. `Card()` - 28 edges
8. `rules` - 21 edges
9. `useDraft()` - 19 edges
10. `BookingsPage()` - 18 edges

## Surprising Connections (you probably didn't know these)
- `EarningsPage()` --indirect_call--> `toEarningRow()`  [INFERRED]
  keplix-webpage-vendors/app/(portal)/earnings/page.jsx → keplix-webpage-vendors/lib/entities.js
- `NewServicePage()` --calls--> `usePortalHeader()`  [EXTRACTED]
  keplix-webpage-vendors/app/(portal)/services/new/page.jsx → keplix-webpage-vendors/app/(portal)/layout.jsx
- `AuthError()` --calls--> `logBoundaryError()`  [EXTRACTED]
  keplix-webpage-vendors/app/(auth)/error.js → keplix-webpage-vendors/components/shell/RouteFallback.jsx
- `ForgotPasswordPage()` --calls--> `validate()`  [EXTRACTED]
  keplix-webpage-vendors/app/(auth)/forgot-password/page.jsx → keplix-webpage-vendors/shared/utils/validation.js
- `ResetPasswordPage()` --indirect_call--> `rulePassword()`  [INFERRED]
  keplix-webpage-vendors/app/(auth)/reset-password/page.jsx → keplix-webpage-vendors/shared/utils/validation.js

## Import Cycles
- None detected.

## Communities (41 total, 14 thin omitted)

### Community 0 - "useToast"
Cohesion: 0.06
Nodes (82): billAPI, bookingsAPI, inspectionAPI, walkInsAPI, ServiceSetupPage(), BookingDetailPage(), RejectOrderPage(), SCHEMA (+74 more)

### Community 1 - "Toast.jsx"
Cohesion: 0.07
Nodes (47): metadata, AddressEntryPage(), SCHEMA, DAYS, SetBreaksPage(), DocumentsUploadPage(), SCHEMA, OwnerDetailsPage() (+39 more)

### Community 2 - "RouteFallback.jsx"
Cohesion: 0.22
Nodes (10): AuthError(), AppError(), metadata, OnboardingError(), PortalError(), FullPageLoading(), FullPageState(), HomeButton() (+2 more)

### Community 3 - "validate"
Cohesion: 0.08
Nodes (41): authAPI, OtpStep(), ForgotPasswordOtpPage(), ForgotPasswordPage(), SCHEMA, stepStore, useResendCountdown(), useStepValue() (+33 more)

### Community 4 - "completion/page.jsx"
Cohesion: 0.39
Nodes (5): CompletionForm(), draftKey(), SCHEMA, BILL_NOT_ISSUED_MESSAGE, completionFailureKind()

### Community 6 - "dependencies"
Cohesion: 0.05
Nodes (40): axios, eslint, eslint-config-next, leaflet, lucide-react, next, dependencies, axios (+32 more)

### Community 7 - "(portal)/documents/page.jsx"
Cohesion: 0.13
Nodes (25): documentsAPI, vendorAPI, DOC_LABELS, docLabel(), DocumentsPage(), isVerified(), LOCKED_TYPES, SCHEMA (+17 more)

### Community 8 - "AuthContext.jsx"
Cohesion: 0.07
Nodes (41): ok(), syncSession(), withHeldMirror(), paymentsAPI, GROUPS, ScreenIndexPage(), TEST_ACCOUNTS, AuthContext (+33 more)

### Community 9 - "renderSocialCard"
Cohesion: 0.14
Nodes (19): alt, contentType, Image(), size, alt, contentType, Image(), size (+11 more)

### Community 10 - "servicePricing.js"
Cohesion: 0.07
Nodes (59): buildServiceForm(), servicesAPI, ChooseServiceForm(), DURATIONS, NO_SEGMENTS, SCHEMA, NewServicePage(), ChipsField() (+51 more)

### Community 11 - "hooks.mjs"
Cohesion: 0.20
Nodes (5): here, MAP, root, storage, store

### Community 12 - "maintenance.js"
Cohesion: 0.12
Nodes (22): dmSans, metadata, WHY: reading the request headers opts the app into dynamic rendering,, Providers(), PUBLIC_ASSETS, robots(), sitemap(), MaintenanceGate() (+14 more)

### Community 13 - "next.config.mjs"
Cohesion: 0.25
Nodes (7): nextConfig, NOTE: the Content-Security-Policy is NOT set here. It needs a per-request, WHY: the portal handles vendor auth tokens and payout details;, WHY: vendor-uploaded files are served/proxied by the app; stop, WHY: booking/vendor ids live in our URLs — send only the origin, WHY: camera=(self) because vendors photograph vehicles during, WHY: legacy backstop for CSP frame-ancestors — blocks clickjacking

### Community 14 - "keplix-webpage-vendors"
Cohesion: 0.25
Nodes (7): Deploying, How it is put together, keplix-webpage-vendors, Maintenance mode, Running it, Screen index (dev only), Things worth knowing before you change something

### Community 16 - "route.js"
Cohesion: 0.60
Nodes (4): clip(), pick(), POST(), WHY: the policy in next.config.mjs is report-only until real flows prove it

### Community 27 - "csp.js"
Cohesion: 0.29
Nodes (6): apiOrigins, buildCsp(), makeNonce(), supabaseOrigins, config, proxy()

### Community 36 - "profile/page.jsx"
Cohesion: 0.26
Nodes (13): FIELDS, PHOTO_TYPES, ProfilePage(), SCHEMA, DEFAULT_CENTER, MapPicker(), toAddress(), ADDRESS_FIELDS (+5 more)

### Community 37 - "AlertSettings.jsx"
Cohesion: 0.16
Nodes (25): AlertSettings(), isSoundEnabled(), playAlertBeep(), setSoundEnabled(), stopAlertBeep(), API_BASE_URL, isBrowserNotifyEnabled(), isBrowserNotifySupported() (+17 more)

### Community 39 - "mockSupabase.mjs"
Cohesion: 0.22
Nodes (5): calls, handlers, holdLog, NAMES, supabase

### Community 40 - "mockApi.mjs"
Cohesion: 0.50
Nodes (3): api, apiCalls, apiHandlers

### Community 42 - "plans/page.jsx"
Cohesion: 0.14
Nodes (21): subscriptionsAPI, SubscriptionPage(), PlansPage(), SubscriptionBanner(), TONES, useSubscription(), bannerFor(), checkoutOptions() (+13 more)

### Community 43 - "(portal)/layout.jsx"
Cohesion: 0.05
Nodes (58): chatAPI, notificationsAPI, reviewsAPI, JobCompletedPage(), BookingInspectionPage(), RejectionSentPage(), HeaderContext, PortalLayout() (+50 more)

## Knowledge Gaps
- **148 isolated node(s):** `metadata`, `metadata`, `SCHEMA`, `metadata`, `metadata` (+143 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **14 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Button()` connect `validate` to `useToast`, `Toast.jsx`, `RouteFallback.jsx`, `completion/page.jsx`, `profile/page.jsx`, `(portal)/documents/page.jsx`, `plans/page.jsx`, `(portal)/layout.jsx`, `servicePricing.js`, `maintenance.js`?**
  _High betweenness centrality (0.044) - this node is a cross-community bridge._
- **Why does `usePortalHeader()` connect `(portal)/layout.jsx` to `useToast`, `Toast.jsx`, `completion/page.jsx`, `profile/page.jsx`, `(portal)/documents/page.jsx`, `servicePricing.js`, `plans/page.jsx`?**
  _High betweenness centrality (0.034) - this node is a cross-community bridge._
- **Why does `useAuth()` connect `useToast` to `Toast.jsx`, `validate`, `completion/page.jsx`, `profile/page.jsx`, `(portal)/documents/page.jsx`, `AuthContext.jsx`, `plans/page.jsx`, `(portal)/layout.jsx`, `servicePricing.js`?**
  _High betweenness centrality (0.031) - this node is a cross-community bridge._
- **What connects `metadata`, `metadata`, `SCHEMA` to the rest of the system?**
  _148 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `useToast` be split into smaller, more focused modules?**
  _Cohesion score 0.058236808236808234 - nodes in this community are weakly interconnected._
- **Should `Toast.jsx` be split into smaller, more focused modules?**
  _Cohesion score 0.07365967365967366 - nodes in this community are weakly interconnected._
- **Should `validate` be split into smaller, more focused modules?**
  _Cohesion score 0.07769973661106233 - nodes in this community are weakly interconnected._