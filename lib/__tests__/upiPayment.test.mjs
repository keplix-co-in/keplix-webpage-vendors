// Run: node --test lib/__tests__/upiPayment.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  cleanUtr, isValidUtr, qrDataUri, paymentStatusLabel, refundLabel, canRequestRefund, upiErrorMessage, upiErrorCode,
  isDeadOrderCode, shouldRefreshSubscription,
} from '../upiPayment.js';

test('cleanUtr strips everything but digits', () => {
  assert.equal(cleanUtr(' 4123 4567 8901 '), '412345678901');
  assert.equal(cleanUtr('ab12-3'), '123');
  assert.equal(cleanUtr(null), '');
});

test('isValidUtr needs exactly 12 digits', () => {
  assert.equal(isValidUtr('412345678901'), true);
  assert.equal(isValidUtr('4123 4567 8901'), true);
  assert.equal(isValidUtr('41234567890'), false);
  assert.equal(isValidUtr('4123456789012'), false);
  assert.equal(isValidUtr(''), false);
});

test('qrDataUri encodes the svg', () => {
  const uri = qrDataUri('<svg a="#"/>');
  assert.ok(uri.startsWith('data:image/svg+xml;utf8,'));
  assert.ok(uri.includes('%3Csvg'));
  assert.ok(!uri.includes('#'));
});

test('paymentStatusLabel', () => {
  assert.equal(paymentStatusLabel({ status: 'paid' }).label, 'Paid');
  assert.equal(paymentStatusLabel({ status: 'pending_check' }).label, 'Under check');
  const r = paymentStatusLabel({ status: 'rejected', reject_reason: 'Amount short' });
  assert.equal(r.label, 'Rejected');
  assert.equal(r.reason, 'Amount short');
  assert.equal(paymentStatusLabel({ status: 'failed' }).tone, 'danger');
});

test('refundLabel', () => {
  assert.equal(refundLabel({ refund_status: null }), null);
  assert.equal(refundLabel({}), null);
  assert.equal(refundLabel({ refund_status: 'requested' }), 'Refund requested');
  assert.equal(refundLabel({ refund_status: 'refunded', refund_amount: 999 }), 'Refunded ₹999');
  assert.equal(refundLabel({ refund_status: 'declined' }), 'Refund declined');
});

test('canRequestRefund only on paid rows with no refund status', () => {
  assert.equal(canRequestRefund({ status: 'paid', refund_status: null }), true);
  assert.equal(canRequestRefund({ status: 'paid' }), true);
  assert.equal(canRequestRefund({ status: 'paid', refund_status: 'requested' }), false);
  assert.equal(canRequestRefund({ status: 'pending_check' }), false);
  assert.equal(canRequestRefund(null), false);
});

test('upiErrorMessage maps 503 and passes server text through', () => {
  assert.match(upiErrorMessage({ status: 503, error: 'x' }), /not set up yet/);
  assert.match(upiErrorMessage({ code: 'UPI_NOT_CONFIGURED' }), /not set up yet/);
  assert.equal(upiErrorMessage({ status: 409, code: 'UTR_ALREADY_USED', error: 'Used' }), 'Used');
  assert.equal(upiErrorCode({ details: { code: 'ORDER_EXPIRED' } }), 'ORDER_EXPIRED');
});

test('dead orders offer Start again: expired, already used or missing', () => {
  for (const c of ['ORDER_EXPIRED', 'ORDER_NOT_OPEN', 'ORDER_NOT_FOUND']) assert.equal(isDeadOrderCode(c), true);
  for (const c of ['UTR_ALREADY_USED', 'PAYMENT_UNDER_CHECK', null, undefined]) assert.equal(isDeadOrderCode(c), false);
});

test('the subscription reloads when the server says its state changed', () => {
  for (const c of ['PAYMENT_UNDER_CHECK', 'ORDER_NOT_OPEN', 'ORDER_NOT_FOUND']) assert.equal(shouldRefreshSubscription(c), true);
  // A reused UTR or an expired order is the garage's to fix on this screen; no reload needed.
  for (const c of ['UTR_ALREADY_USED', 'ORDER_EXPIRED', null]) assert.equal(shouldRefreshSubscription(c), false);
});
