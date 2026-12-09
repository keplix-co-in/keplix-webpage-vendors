// Run: node --test lib/__tests__/subscriptionExpired.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isSubscriptionExpired, SUBSCRIPTION_EXPIRED_MESSAGE } from '../subscriptionExpired.js';

test('only 403 with code SUBSCRIPTION_EXPIRED matches', () => {
  assert.equal(isSubscriptionExpired(403, { code: 'SUBSCRIPTION_EXPIRED' }), true);
  assert.equal(isSubscriptionExpired(403, { code: 'VENDOR_NOT_APPROVED' }), false);
  assert.equal(isSubscriptionExpired(401, { code: 'SUBSCRIPTION_EXPIRED' }), false);
  assert.equal(isSubscriptionExpired(403, null), false);
});

test('message points at the subscription page', () => {
  assert.match(SUBSCRIPTION_EXPIRED_MESSAGE, /Subscription/);
});
