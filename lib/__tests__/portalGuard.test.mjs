// Run: node --test lib/__tests__/portalGuard.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { portalRedirectFor } from '../portalGuard.js';

test('L-15: unfinished onboarding is sent to onboarding', () => {
  assert.equal(portalRedirectFor('/onboarding'), '/onboarding');
  assert.equal(portalRedirectFor('/onboarding/welcome'), '/onboarding/welcome');
});

test('L-15: finished vendors, non-vendors and preview stay put', () => {
  assert.equal(portalRedirectFor('/dashboard'), null);
  assert.equal(portalRedirectFor(null), null);
  assert.equal(portalRedirectFor('/onboarding', true), null);
});
