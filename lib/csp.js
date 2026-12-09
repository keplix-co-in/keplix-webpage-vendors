/**
 * Content-Security-Policy builder for the vendor portal (used by proxy.js).
 *
 * The CSP is assembled from what the app actually loads today (grepped, not
 * guessed):
 *   - https://accounts.google.com/gsi/client  -> components/auth/GoogleButton.jsx
 *     (script + the One Tap/button iframe it injects)
 *   - https://nominatim.openstreetmap.org     -> components/onboarding/MapPicker.jsx
 *     (reverse geocode / search fetches)
 *   - https://keplix.co.in/status.json         -> components/shell/MaintenanceGate.jsx
 *     (maintenance switch, shared with the main site)
 *   - https://{s}.tile.openstreetmap.org      -> components/onboarding/MapPicker.jsx
 *     (Leaflet raster tiles; {s} expands to a/b/c subdomains)
 *   - https://res.cloudinary.com              -> vendor/booking images served by the backend
 *   - data: / blob:                           -> local file-picker previews in
 *     components/onboarding/PhotoPickers.jsx and components/bookings/InspectionSheet.jsx
 *   - NEXT_PUBLIC_API_URL origin (http(s) + ws(s)) -> lib/apiConfig.js and the
 *     socket.io client in lib/socket.js
 *
 * Fonts are loaded via next/font/google (app/layout.js), which downloads and
 * self-hosts the files at build time, so no fonts.googleapis.com /
 * fonts.gstatic.com entry is required — they are served from 'self'.
 */

// Derive the backend origin for connect-src. lib/apiConfig.js throws when
// NEXT_PUBLIC_API_URL is unset, but the config must not: `next lint`, codegen
// and some tooling load this file without an env file, and failing here would
// break them with an unrelated-looking error. Unset simply means "no extra
// origin" — the app itself will still complain loudly at runtime.
const apiOrigins = (() => {
  const raw = process.env.NEXT_PUBLIC_API_URL;
  if (!raw) return [];
  try {
    const { origin, protocol, host } = new URL(raw);
    // socket.io upgrades to a WebSocket against the same host, which counts as
    // a separate scheme for connect-src.
    const wsScheme = protocol === 'https:' ? 'wss:' : 'ws:';
    return [origin, `${wsScheme}//${host}`];
  } catch {
    return [];
  }
})();

// Supabase Auth origin (lib/supabase.js) built from the same env var the client
// uses, so pointing the portal at another Supabase project cannot silently
// break sign-in under the enforcing CSP. Falls back to the current project when
// the var is absent (tooling that loads this file without an env file).
const SUPABASE_FALLBACK = 'https://ruvtpvypjgqzfqfdjguz.supabase.co';
const supabaseOrigins = (() => {
  let parsed;
  try {
    parsed = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL || SUPABASE_FALLBACK);
  } catch {
    parsed = new URL(SUPABASE_FALLBACK);
  }
  // wss: covers supabase-js Realtime, which opens a WebSocket on the same host
  // if it is ever used; connect-src treats ws(s) as a separate scheme.
  return [parsed.origin, `${parsed.protocol === 'https:' ? 'wss:' : 'ws:'}//${parsed.host}`];
})();


const isProdEnv = () => process.env.NODE_ENV === 'production';

/**
 * Builds the CSP for one request.
 *
 * WHY a nonce (audit L-02): script-src used to carry 'unsafe-inline' because
 * Next injects inline bootstrap/flight scripts on every page, which made the
 * CSP useless against injected inline scripts. Now proxy.js mints a nonce per
 * request, Next stamps it on its own inline scripts (it reads it from this
 * header), and 'strict-dynamic' lets those trusted scripts load the rest
 * (GIS and Razorpay are created via document.createElement('script') in
 * GoogleButton.jsx / lib/subscription.js). Browsers that support
 * 'strict-dynamic' ignore 'self' and the host entries; they stay only as a
 * fallback for old browsers. 'unsafe-eval' is dev-only (React Refresh).
 */
export function buildCsp(nonce, { isProd = isProdEnv() } = {}) {
  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic' ${isProd ? '' : "'unsafe-eval' "}https://accounts.google.com https://checkout.razorpay.com`,
    // Tailwind/Next inject style tags; leaflet's CSS is bundled and served from 'self'.
    // accounts.google.com: the Google button loads /gsi/style from there.
    "style-src 'self' 'unsafe-inline' https://accounts.google.com",
    "img-src 'self' data: blob: https://*.razorpay.com https://res.cloudinary.com https://*.tile.openstreetmap.org",
    "font-src 'self' data:",
    `connect-src 'self' https://accounts.google.com ${supabaseOrigins.join(' ')} https://nominatim.openstreetmap.org https://keplix.co.in https://api.razorpay.com https://lumberjack.razorpay.com${apiOrigins.length ? ` ${apiOrigins.join(' ')}` : ''}`,
    // Google Identity Services renders its button/One Tap prompt in an iframe.
    "frame-src 'self' https://accounts.google.com https://api.razorpay.com https://checkout.razorpay.com",
    "worker-src 'self' blob:",
    "form-action 'self'",
    // Nobody may frame the portal (the modern equivalent of X-Frame-Options).
    "frame-ancestors 'none'",
    // Pin <base href> so an injected tag cannot re-root every relative URL.
    "base-uri 'self'",
    // No <object>/<embed>/<applet> is used anywhere in the portal.
    "object-src 'none'",
    // Violations land in app/api/csp-report/route.js (Vercel function logs).
    'report-uri /api/csp-report',
    'report-to csp',
  ].join('; ');
}

/** Random per-request nonce (128 bits, base64). Works in the proxy runtime. */
export function makeNonce() {
  return btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(16))));
}
