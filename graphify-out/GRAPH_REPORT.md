# Graph Report - keplix-webpage-vendors  (2026-12-07)

## Corpus Check
- 203 files · ~99,841 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 836 nodes · 2437 edges · 44 communities (29 shown, 15 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 18 edges (avg confidence: 0.78)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `7f6b8077`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- (portal)/layout.jsx
- useToast
- RouteFallback.jsx
- sign-up/page.jsx
- UpiPay.jsx
- reviews/page.jsx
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
- isJobOverdue
- mockSupabase.mjs
- mockApi.mjs
- JobTimeline.jsx
- plans/page.jsx
- InspectionSheet.jsx

## God Nodes (most connected - your core abstractions)
1. `usePortalHeader()` - 57 edges
2. `useToast()` - 51 edges
3. `useAuth()` - 46 edges
4. `validate()` - 41 edges
5. `Button()` - 40 edges
6. `formatMoney()` - 35 edges
7. `Card()` - 29 edges
8. `rules` - 21 edges
9. `useDraft()` - 19 edges
10. `BookingsPage()` - 18 edges

## Surprising Connections (you probably didn't know these)
- `ForgotPasswordPage()` --calls--> `validate()`  [EXTRACTED]
  keplix-webpage-vendors/app/(auth)/forgot-password/page.jsx → keplix-webpage-vendors/shared/utils/validation.js
- `ServiceSetupPage()` --indirect_call--> `formatMoney()`  [INFERRED]
  keplix-webpage-vendors/app/(onboarding)/onboarding/services/setup/page.jsx → keplix-webpage-vendors/lib/format.js
- `BookingInspectionPage()` --calls--> `usePortalHeader()`  [EXTRACTED]
  keplix-webpage-vendors/app/(portal)/bookings/[id]/inspection/page.jsx → keplix-webpage-vendors/app/(portal)/layout.jsx
- `EarningsPage()` --indirect_call--> `isEarningBooking()`  [INFERRED]
  keplix-webpage-vendors/app/(portal)/earnings/page.jsx → keplix-webpage-vendors/lib/entities.js
- `EarningsPage()` --indirect_call--> `toEarningRow()`  [INFERRED]
  keplix-webpage-vendors/app/(portal)/earnings/page.jsx → keplix-webpage-vendors/lib/entities.js

## Import Cycles
- None detected.

## Communities (44 total, 15 thin omitted)

### Community 0 - "(portal)/layout.jsx"
Cohesion: 0.06
Nodes (96): billAPI, bookingsAPI, walkInsAPI, JobCompletedPage(), BookingDetailPage(), RejectOrderPage(), SCHEMA, RejectionSentPage() (+88 more)

### Community 1 - "useToast"
Cohesion: 0.07
Nodes (58): metadata, AddressEntryPage(), SCHEMA, DAYS, SetBreaksPage(), DocumentsUploadPage(), SCHEMA, OwnerDetailsPage() (+50 more)

### Community 2 - "RouteFallback.jsx"
Cohesion: 0.23
Nodes (10): AuthError(), AppError(), metadata, OnboardingError(), PortalError(), FullPageLoading(), FullPageState(), HomeButton() (+2 more)

### Community 3 - "sign-up/page.jsx"
Cohesion: 0.08
Nodes (36): authAPI, OtpStep(), ForgotPasswordOtpPage(), ForgotPasswordPage(), SCHEMA, stepStore, useResendCountdown(), useStepValue() (+28 more)

### Community 4 - "UpiPay.jsx"
Cohesion: 0.23
Nodes (19): SubscriptionPage(), copyText(), PaymentUnderCheck(), UpiPay(), useSubscriptionPayments(), canRequestRefund(), cleanUtr(), DEAD_ORDER_CODES (+11 more)

### Community 5 - "reviews/page.jsx"
Cohesion: 0.13
Nodes (19): chatAPI, notificationsAPI, reviewsAPI, Messages(), SCHEMA, ReviewsPage(), SCHEMA, StarRating() (+11 more)

### Community 6 - "dependencies"
Cohesion: 0.05
Nodes (40): axios, eslint, eslint-config-next, leaflet, lucide-react, next, dependencies, axios (+32 more)

### Community 7 - "(portal)/documents/page.jsx"
Cohesion: 0.13
Nodes (23): documentsAPI, vendorAPI, DOC_LABELS, docLabel(), DocumentsPage(), isVerified(), LOCKED_TYPES, SCHEMA (+15 more)

### Community 8 - "AuthContext.jsx"
Cohesion: 0.07
Nodes (41): ok(), syncSession(), withHeldMirror(), paymentsAPI, GROUPS, ScreenIndexPage(), TEST_ACCOUNTS, AuthContext (+33 more)

### Community 9 - "renderSocialCard"
Cohesion: 0.14
Nodes (19): alt, contentType, Image(), size, alt, contentType, Image(), size (+11 more)

### Community 10 - "servicePricing.js"
Cohesion: 0.07
Nodes (61): buildServiceForm(), servicesAPI, ChooseServiceForm(), NewServicePage(), ChipsField(), cell(), LineRow(), money() (+53 more)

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
Cohesion: 0.24
Nodes (14): FIELDS, PHOTO_TYPES, ProfilePage(), SCHEMA, DEFAULT_CENTER, MapPicker(), toAddress(), ADDRESS_FIELDS (+6 more)

### Community 37 - "AlertSettings.jsx"
Cohesion: 0.13
Nodes (29): AlertSettings(), PortalHeader(), Avatar(), Toggle(), isSoundEnabled(), playAlertBeep(), setSoundEnabled(), stopAlertBeep() (+21 more)

### Community 38 - "isJobOverdue"
Cohesion: 0.83
Nodes (3): getJobDurationMinutes(), getJobStartedAt(), isJobOverdue()

### Community 39 - "mockSupabase.mjs"
Cohesion: 0.22
Nodes (5): calls, handlers, holdLog, NAMES, supabase

### Community 40 - "mockApi.mjs"
Cohesion: 0.50
Nodes (3): api, apiCalls, apiHandlers

### Community 42 - "plans/page.jsx"
Cohesion: 0.11
Nodes (26): subscriptionsAPI, PlansPage(), SubscriptionBanner(), TONES, billStatusText(), canMarkPaid(), isValidMethod(), METHOD_LABEL (+18 more)

### Community 43 - "InspectionSheet.jsx"
Cohesion: 0.19
Nodes (11): inspectionAPI, BookingInspectionPage(), WalkInInspection(), InspectionSheet(), COMPONENT_ICON, DEFAULT_STATUS, FALLBACK_ICON, iconFor() (+3 more)

## Knowledge Gaps
- **149 isolated node(s):** `metadata`, `metadata`, `SCHEMA`, `metadata`, `metadata` (+144 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **15 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Button()` connect `(portal)/layout.jsx` to `useToast`, `RouteFallback.jsx`, `sign-up/page.jsx`, `profile/page.jsx`, `reviews/page.jsx`, `UpiPay.jsx`, `(portal)/documents/page.jsx`, `plans/page.jsx`, `InspectionSheet.jsx`, `servicePricing.js`, `maintenance.js`?**
  _High betweenness centrality (0.046) - this node is a cross-community bridge._
- **Why does `usePortalHeader()` connect `(portal)/layout.jsx` to `useToast`, `profile/page.jsx`, `reviews/page.jsx`, `UpiPay.jsx`, `(portal)/documents/page.jsx`, `servicePricing.js`, `InspectionSheet.jsx`, `plans/page.jsx`?**
  _High betweenness centrality (0.034) - this node is a cross-community bridge._
- **Why does `useToast()` connect `useToast` to `(portal)/layout.jsx`, `profile/page.jsx`, `reviews/page.jsx`, `UpiPay.jsx`, `(portal)/documents/page.jsx`, `servicePricing.js`, `plans/page.jsx`, `InspectionSheet.jsx`?**
  _High betweenness centrality (0.033) - this node is a cross-community bridge._
- **What connects `metadata`, `metadata`, `SCHEMA` to the rest of the system?**
  _149 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `(portal)/layout.jsx` be split into smaller, more focused modules?**
  _Cohesion score 0.05592528982395878 - nodes in this community are weakly interconnected._
- **Should `useToast` be split into smaller, more focused modules?**
  _Cohesion score 0.06712564543889846 - nodes in this community are weakly interconnected._
- **Should `sign-up/page.jsx` be split into smaller, more focused modules?**
  _Cohesion score 0.0768361581920904 - nodes in this community are weakly interconnected._