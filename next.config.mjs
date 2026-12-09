// NOTE: the Content-Security-Policy is NOT set here. It needs a per-request
// nonce, so it is built in lib/csp.js and attached by proxy.js (audit L-02).
// Keep it out of this file or browsers will enforce two policies.

/** @type {import('next').NextConfig} */
const nextConfig = {
  async headers() {
    return [
      {
        // The service worker must never be served stale — a cached copy would
        // keep delivering alerts with old code — and is scoped to the whole site.
        source: '/sw.js',
        headers: [
          { key: 'Cache-Control', value: 'no-cache, no-store, must-revalidate' },
          { key: 'Service-Worker-Allowed', value: '/' },
          { key: 'Content-Type', value: 'text/javascript; charset=utf-8' },
        ],
      },
      {
        source: '/:path*',
        headers: [
          {
            // WHY: the portal handles vendor auth tokens and payout details;
            // pin browsers to HTTPS for two years, subdomains included, so a
            // plain-http first request can never be downgraded/intercepted.
            key: 'Strict-Transport-Security',
            value: 'max-age=63072000; includeSubDomains',
          },
          {
            // WHY: vendor-uploaded files are served/proxied by the app; stop
            // the browser from sniffing a mislabelled upload into a script.
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            // WHY: booking/vendor ids live in our URLs — send only the origin
            // cross-site (and nothing at all when downgrading to http).
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin',
          },
          {
            // WHY: camera=(self) because vendors photograph vehicles during
            // inspection/completion; geolocation=(self) for the onboarding map
            // picker's "use my location"; microphone=() because nothing in the
            // portal records audio, so deny it outright.
            key: 'Permissions-Policy',
            value: 'camera=(self), geolocation=(self), microphone=()',
          },
          {
            // WHY: legacy backstop for CSP frame-ancestors — blocks clickjacking
            // of the portal's action buttons in browsers that ignore the former.
            key: 'X-Frame-Options',
            value: 'DENY',
          },
          {
            // Names the `report-to csp` group used by the CSP below.
            key: 'Reporting-Endpoints',
            value: 'csp="/api/csp-report"',
          },
        ],
      },
    ];
  },
};

export default nextConfig;
