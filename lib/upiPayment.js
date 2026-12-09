// Pure helpers for the direct-UPI subscription flow (no React, no aliases) so
// they can be unit-tested with node:test.
//
// Owner decision 2026-12-05: garages pay the plan by UPI straight to the
// business bank account, with no gateway. The garage types the UTR and the
// owner checks the bank and approves in admin. Contract:
// keplix-backend/docs/SUBSCRIPTIONS_API.md "Direct UPI payments".

/** Keeps digits only (strips spaces, dashes, letters). */
export const cleanUtr = (value) => String(value ?? '').replace(/\D/g, '');

/** A UTR / UPI Ref No. is exactly 12 digits. */
export const isValidUtr = (value) => /^\d{12}$/.test(cleanUtr(value));

/** Data URI for the server's QR SVG, used as an <img> src (img-src allows data:). */
export const qrDataUri = (svg) => `data:image/svg+xml;utf8,${encodeURIComponent(String(svg ?? ''))}`;

const money = (n) => `₹${Number(n).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

/** { label, tone } for a payment row. Tones match components/ui/Badge. */
export function paymentStatusLabel(row) {
  switch (row?.status) {
    case 'paid': return { label: 'Paid', tone: 'success' };
    case 'pending_check': return { label: 'Under check', tone: 'warning' };
    case 'rejected': return { label: 'Rejected', tone: 'danger', reason: row.reject_reason || null };
    case 'failed': return { label: 'Failed', tone: 'danger' };
    default: return { label: row?.status ? String(row.status) : 'Unknown', tone: 'neutral' };
  }
}

/** Refund label for a row, or null when there is no refund activity. */
export function refundLabel(row) {
  switch (row?.refund_status) {
    case 'requested': return 'Refund requested';
    case 'refunded': return Number.isFinite(Number(row.refund_amount)) && row.refund_amount !== null
      ? `Refunded ${money(row.refund_amount)}` : 'Refunded';
    case 'declined': return 'Refund declined';
    default: return null;
  }
}

/** Refund can be asked for on a paid row with no refund status yet. */
export const canRequestRefund = (row) => row?.status === 'paid' && !row.refund_status;

/** Server error codes the pay page shows messages for. */
export const UPI_ERROR_CODES = ['UTR_ALREADY_USED', 'ORDER_EXPIRED', 'ORDER_NOT_OPEN', 'PAYMENT_UNDER_CHECK'];

/** Plain-language message for a failed UPI call (api layer envelope). */
export function upiErrorMessage(res) {
  const code = res?.code ?? res?.details?.code ?? res?.details?.error?.code;
  if (res?.status === 503 || code === 'UPI_NOT_CONFIGURED') {
    return 'UPI payments are not set up yet. Please try again later.';
  }
  return res?.error || 'Something went wrong. Please try again.';
}

export const upiErrorCode = (res) => res?.code ?? res?.details?.code ?? res?.details?.error?.code ?? null;

// Review fix 2026-12-05: these codes mean the order on screen can no longer be
// paid (it timed out, was already used, or is gone), so the page must let the
// garage start a fresh one instead of leaving a dead QR up.
export const DEAD_ORDER_CODES = ['ORDER_EXPIRED', 'ORDER_NOT_OPEN', 'ORDER_NOT_FOUND'];
export const isDeadOrderCode = (code) => DEAD_ORDER_CODES.includes(code);

// These codes mean the server's view of the subscription changed under us
// (a check is already pending, or the order was used elsewhere). Reload the
// subscription so the page swaps to "Payment under check" or the fresh state.
export const REFRESH_CODES = ['PAYMENT_UNDER_CHECK', 'ORDER_NOT_OPEN', 'ORDER_NOT_FOUND'];
export const shouldRefreshSubscription = (code) => REFRESH_CODES.includes(code);
