import { NextResponse } from 'next/server';
import { buildCsp, makeNonce } from '@/lib/csp';

/**
 * Two jobs:
 *  1. Makes /dev/* a real 404 in production (see below).
 *  2. Attaches the per-request-nonce Content-Security-Policy (audit L-02) so
 *     script-src can drop 'unsafe-inline'. The nonce is forwarded to
 *     app/layout.js through the request headers (x-nonce); Next itself also
 *     reads it from the request's CSP header to stamp its inline scripts.
 *
 * /dev: app/dev/layout.js already calls notFound(), but the response still
 * went out as HTTP 200 (the root Suspense shell flushes first). Answering here
 * means the route is never rendered, so the status is correct. `next dev` is
 * unaffected, which is the point of the tool.
 */
export function proxy(request) {
  const { pathname } = request.nextUrl;
  if (
    process.env.NODE_ENV === 'production' &&
    (pathname === '/dev' || pathname.startsWith('/dev/'))
  ) {
    return new NextResponse('Not Found', {
      status: 404,
      headers: {
        'content-type': 'text/plain; charset=utf-8',
        'x-robots-tag': 'noindex, nofollow',
      },
    });
  }

  const nonce = makeNonce();
  const csp = buildCsp(nonce);
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set('x-nonce', nonce);
  requestHeaders.set('content-security-policy', csp);

  const response = NextResponse.next({ request: { headers: requestHeaders } });
  response.headers.set('Content-Security-Policy', csp);
  return response;
}

export const config = {
  // Pages only: skip API routes, static assets, the service worker and
  // prefetches (which carry no HTML to nonce).
  matcher: [
    {
      source: '/((?!api|_next/static|_next/image|favicon.ico|sw.js).*)',
      missing: [
        { type: 'header', key: 'next-router-prefetch' },
        { type: 'header', key: 'purpose', value: 'prefetch' },
      ],
    },
  ],
};
