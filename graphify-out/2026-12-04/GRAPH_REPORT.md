# Graph Report - keplix-webpage-vendors  (2026-12-03)

## Corpus Check
- 197 files · ~97,336 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 805 nodes · 2325 edges · 44 communities (28 shown, 16 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 18 edges (avg confidence: 0.78)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `7f6b8077`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- (portal)/layout.jsx
- validate
- RouteFallback.jsx
- validation.js
- completed/page.jsx
- InspectionSheet.jsx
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
- proxy.js
- AGENTS.md
- eslint.config.mjs
- postcss.config.mjs
- profile/page.jsx
- AlertSettings.jsx
- bucketJobs
- mockSupabase.mjs
- mockApi.mjs
- JobTimeline.jsx
- subscription.js
- messages/page.jsx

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
- `ForgotPasswordPage()` --calls--> `validate()`  [EXTRACTED]
  keplix-webpage-vendors/app/(auth)/forgot-password/page.jsx → keplix-webpage-vendors/shared/utils/validation.js
- `ServiceSetupPage()` --indirect_call--> `formatMoney()`  [INFERRED]
  keplix-webpage-vendors/app/(onboarding)/onboarding/services/setup/page.jsx → keplix-webpage-vendors/lib/format.js
- `JobCompletedPage()` --calls--> `usePortalHeader()`  [EXTRACTED]
  keplix-webpage-vendors/app/(portal)/bookings/[id]/completed/page.jsx → keplix-webpage-vendors/app/(portal)/layout.jsx
- `BookingInspectionPage()` --calls--> `usePortalHeader()`  [EXTRACTED]
  keplix-webpage-vendors/app/(portal)/bookings/[id]/inspection/page.jsx → keplix-webpage-vendors/app/(portal)/layout.jsx
- `RejectionSentPage()` --calls--> `usePortalHeader()`  [EXTRACTED]
  keplix-webpage-vendors/app/(portal)/bookings/[id]/rejected/page.jsx → keplix-webpage-vendors/app/(portal)/layout.jsx

## Import Cycles
- None detected.

## Communities (44 total, 16 thin omitted)

### Community 0 - "(portal)/layout.jsx"
Cohesion: 0.05
Nodes (110): billAPI, bookingsAPI, inspectionAPI, walkInsAPI, notificationsAPI, subscriptionsAPI, CompletionForm(), draftKey() (+102 more)

### Community 1 - "validate"
Cohesion: 0.10
Nodes (38): metadata, AddressEntryPage(), SCHEMA, DAYS, SetBreaksPage(), DocumentsUploadPage(), SCHEMA, OwnerDetailsPage() (+30 more)

### Community 2 - "RouteFallback.jsx"
Cohesion: 0.23
Nodes (10): AuthError(), AppError(), metadata, OnboardingError(), PortalError(), FullPageLoading(), FullPageState(), HomeButton() (+2 more)

### Community 3 - "validation.js"
Cohesion: 0.08
Nodes (38): authAPI, OtpStep(), ForgotPasswordOtpPage(), ForgotPasswordPage(), SCHEMA, stepStore, useResendCountdown(), useStepValue() (+30 more)

### Community 4 - "completed/page.jsx"
Cohesion: 0.33
Nodes (6): JobCompletedPage(), RejectionSentPage(), WalkInClosedPage(), ConfirmationAction(), ConfirmationPanel(), TONES

### Community 5 - "InspectionSheet.jsx"
Cohesion: 0.21
Nodes (10): BookingInspectionPage(), WalkInInspection(), InspectionSheet(), COMPONENT_ICON, DEFAULT_STATUS, FALLBACK_ICON, iconFor(), MAX_PHOTOS_PER_ITEM (+2 more)

### Community 6 - "dependencies"
Cohesion: 0.05
Nodes (40): axios, eslint, eslint-config-next, leaflet, lucide-react, next, dependencies, axios (+32 more)

### Community 7 - "(portal)/documents/page.jsx"
Cohesion: 0.11
Nodes (28): documentsAPI, vendorAPI, OnboardingHubPage(), STEPS, DOC_LABELS, docLabel(), DocumentsPage(), isVerified() (+20 more)

### Community 8 - "AuthContext.jsx"
Cohesion: 0.07
Nodes (40): ok(), syncSession(), withHeldMirror(), paymentsAPI, GROUPS, ScreenIndexPage(), TEST_ACCOUNTS, AuthContext (+32 more)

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
Nodes (21): dmSans, metadata, Providers(), PUBLIC_ASSETS, robots(), sitemap(), MaintenanceGate(), ToastProvider() (+13 more)

### Community 13 - "next.config.mjs"
Cohesion: 0.18
Nodes (10): apiOrigins, csp, nextConfig, WHY: the portal handles vendor auth tokens and payout details;, WHY: vendor-uploaded files are served/proxied by the app; stop, WHY: booking/vendor ids live in our URLs — send only the origin, WHY: camera=(self) because vendors photograph vehicles during, WHY: legacy backstop for CSP frame-ancestors — blocks clickjacking (+2 more)

### Community 14 - "keplix-webpage-vendors"
Cohesion: 0.25
Nodes (7): Deploying, How it is put together, keplix-webpage-vendors, Maintenance mode, Running it, Screen index (dev only), Things worth knowing before you change something

### Community 16 - "route.js"
Cohesion: 0.60
Nodes (4): clip(), pick(), POST(), WHY: the policy in next.config.mjs is report-only until real flows prove it

### Community 36 - "profile/page.jsx"
Cohesion: 0.24
Nodes (14): FIELDS, PHOTO_TYPES, ProfilePage(), SCHEMA, DEFAULT_CENTER, MapPicker(), toAddress(), ADDRESS_FIELDS (+6 more)

### Community 37 - "AlertSettings.jsx"
Cohesion: 0.13
Nodes (29): AlertSettings(), PortalHeader(), Avatar(), Toggle(), isSoundEnabled(), playAlertBeep(), setSoundEnabled(), stopAlertBeep() (+21 more)

### Community 38 - "bucketJobs"
Cohesion: 0.31
Nodes (6): portalRedirectFor(), bucketJobs(), isOngoingStatus(), getJobDurationMinutes(), getJobStartedAt(), isJobOverdue()

### Community 39 - "mockSupabase.mjs"
Cohesion: 0.22
Nodes (5): calls, handlers, holdLog, NAMES, supabase

### Community 40 - "mockApi.mjs"
Cohesion: 0.50
Nodes (3): api, apiCalls, apiHandlers

### Community 42 - "subscription.js"
Cohesion: 0.11
Nodes (21): SubscriptionBanner(), TONES, billStatusText(), canMarkPaid(), isValidMethod(), METHOD_LABEL, PAY_METHODS, bannerFor() (+13 more)

### Community 43 - "messages/page.jsx"
Cohesion: 0.14
Nodes (16): chatAPI, reviewsAPI, Messages(), SCHEMA, ReviewsPage(), customerNameOf(), isEarningBooking(), num() (+8 more)

## Knowledge Gaps
- **149 isolated node(s):** `metadata`, `metadata`, `SCHEMA`, `metadata`, `metadata` (+144 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **16 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Button()` connect `(portal)/layout.jsx` to `validate`, `RouteFallback.jsx`, `validation.js`, `profile/page.jsx`, `InspectionSheet.jsx`, `(portal)/documents/page.jsx`, `servicePricing.js`, `maintenance.js`?**
  _High betweenness centrality (0.044) - this node is a cross-community bridge._
- **Why does `usePortalHeader()` connect `(portal)/layout.jsx` to `completed/page.jsx`, `InspectionSheet.jsx`, `profile/page.jsx`, `(portal)/documents/page.jsx`, `servicePricing.js`, `messages/page.jsx`?**
  _High betweenness centrality (0.035) - this node is a cross-community bridge._
- **Why does `useAuth()` connect `(portal)/layout.jsx` to `validation.js`, `profile/page.jsx`, `(portal)/documents/page.jsx`, `AuthContext.jsx`, `servicePricing.js`, `messages/page.jsx`?**
  _High betweenness centrality (0.032) - this node is a cross-community bridge._
- **What connects `metadata`, `metadata`, `SCHEMA` to the rest of the system?**
  _149 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `(portal)/layout.jsx` be split into smaller, more focused modules?**
  _Cohesion score 0.05320485965647256 - nodes in this community are weakly interconnected._
- **Should `validate` be split into smaller, more focused modules?**
  _Cohesion score 0.09993011879804332 - nodes in this community are weakly interconnected._
- **Should `validation.js` be split into smaller, more focused modules?**
  _Cohesion score 0.07526881720430108 - nodes in this community are weakly interconnected._