import type { NextConfig } from "next";
import { withSentryConfig } from "@sentry/nextjs/config";

const MAIN = "https://keplix.co.in"; // main KEPLIX website (keplix-website SITE_URL)

// Security headers for every page. No script CSP yet: Next inline scripts + Sentry need a nonce setup (open item).
// frame-ancestors/X-Frame-Options stop clickjacking (pay, estimate and approve buttons); the referrer policy keeps the secret
// token in /pay /r /s /u /e /join paths from leaking to other sites; mic/camera only for this site (voice notes, photos),
// and location only for this site (the "Use my location" button in garage setup).
const SECURITY_HEADERS = [
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'; base-uri 'self'; object-src 'none'; form-action 'self'" },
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
