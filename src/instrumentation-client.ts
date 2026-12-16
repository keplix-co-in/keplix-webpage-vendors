import * as Sentry from "@sentry/nextjs";
import { privacy } from "@/lib/sentryScrub";

// Errors and timings only: no session replay, no feedback widget (owner's DPDP rule).
if (process.env.NEXT_PUBLIC_SENTRY_DSN) {
  Sentry.init({ dsn: process.env.NEXT_PUBLIC_SENTRY_DSN, tracesSampleRate: process.env.NODE_ENV === "development" ? 1.0 : 0.1, ...privacy });
}

export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;
