import type { NextConfig } from "next";
import { withSentryConfig } from "@sentry/nextjs/config";

const MAIN = "https://keplix.co.in"; // main KEPLIX website (keplix-website SITE_URL)

const origin = (u?: string) => { try { return u ? new URL(u).origin : ""; } catch { return ""; } };
const DEV = process.env.NODE_ENV === "development";
const SUPABASE = origin(process.env.NEXT_PUBLIC_SUPABASE_URL);
/**
 * What a page may load and where it may send data. Data can only go to our own server, Supabase sign-in, Sentry and the address
 * lookup in setup, so a script that slips in has nowhere to send a sign-in token. Scripts load only from this site; Next's own
 * inline start-up scripts still need 'unsafe-inline' (removing it needs a nonce, which makes every page dynamic).
 */
const CSP = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${DEV ? " 'unsafe-eval'" : ""}`, // React's dev tools use eval, the real build does not
  "style-src 'self' 'unsafe-inline'",
  "font-src 'self' data:",
  "img-src 'self' data: blob: https://*.backblazeb2.com", // job photos and logos in the private bucket
  "media-src 'self' data: blob:",
  "worker-src 'self' blob:",
  "frame-src 'none'",
  ["connect-src 'self' data: blob:", origin(process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8080"), SUPABASE, SUPABASE.replace(/^http/, "ws"), origin(process.env.NEXT_PUBLIC_SENTRY_DSN), "https://nominatim.openstreetmap.org", DEV ? "ws:" : ""].filter(Boolean).join(" "),
  "frame-ancestors 'none'", "base-uri 'self'", "object-src 'none'", "form-action 'self'",
].join("; ");

// Security headers for every page.
// frame-ancestors/X-Frame-Options stop clickjacking (pay, estimate and approve buttons); the referrer policy keeps the secret
// token in /pay /r /s /u /e /join paths from leaking to other sites; mic/camera only for this site (voice notes, photos),
// and location only for this site (the "Use my location" button in garage setup).
const SECURITY_HEADERS = [
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Content-Security-Policy", value: CSP },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(self), microphone=(self), geolocation=(self), payment=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [
      { source: "/:path*", headers: SECURITY_HEADERS },
      // signed-in app pages: never stored by a shared cache or the back button of a shared device
      { source: "/app/:path*", headers: [{ key: "Cache-Control", value: "no-store" }] },
    ];
  },
  // Legal pages live on the main website. Old links here keep working.
  async redirects() {
    return [
      { source: "/terms", destination: `${MAIN}/terms`, permanent: true },
      { source: "/privacy", destination: `${MAIN}/privacy-policy`, permanent: true },
      { source: "/pricing", destination: MAIN, permanent: true },
    ];
  },
};

export default withSentryConfig(nextConfig, { org: "keplix", project: "keplix-web", silent: !process.env.CI, telemetry: false });
