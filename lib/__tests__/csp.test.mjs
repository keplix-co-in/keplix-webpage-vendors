// Run: node --test lib/__tests__/csp.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildCsp, makeNonce } from '../csp.js';

const scriptSrc = (csp) => csp.split('; ').find((d) => d.startsWith('script-src '));

test('script-src carries the nonce and strict-dynamic, never unsafe-inline', () => {
  const s = scriptSrc(buildCsp('abc123', { isProd: true }));
  assert.match(s, /'nonce-abc123'/);
  assert.match(s, /'strict-dynamic'/);
  assert.ok(!s.includes("'unsafe-inline'"));
  assert.ok(!s.includes("'unsafe-eval'"));
  assert.match(s, /https:\/\/accounts\.google\.com/);
  assert.match(s, /https:\/\/checkout\.razorpay\.com/);
});

test('unsafe-eval only outside production', () => {
  assert.match(scriptSrc(buildCsp('n', { isProd: false })), /'unsafe-eval'/);
});

test('other directives are kept', () => {
  const c = buildCsp('n', { isProd: true });
  for (const d of ["frame-ancestors 'none'", "object-src 'none'", "base-uri 'self'", 'report-uri /api/csp-report']) {
    assert.ok(c.includes(d), d);
  }
});

test('nonces are unique and base64', () => {
  const a = makeNonce(), b = makeNonce();
  assert.notEqual(a, b);
  assert.match(a, /^[A-Za-z0-9+/]+=*$/);
});
