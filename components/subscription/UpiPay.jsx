'use client';

// Direct UPI payment panel. Owner decision 2026-12-05: the garage pays the
// business bank account by UPI, no gateway; the owner checks the bank statement
// and approves in admin, so nothing here ever marks a payment as paid.

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { Card } from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import { useToast } from '@/components/ui/Toast';
import { useUpiMutations } from '@/lib/queries';
import { formatMoney, formatDateTime } from '@/lib/format';
import {
  cleanUtr, isValidUtr, qrDataUri, upiErrorMessage, upiErrorCode, isDeadOrderCode, shouldRefreshSubscription,
} from '@/lib/upiPayment';

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch {
      return false;
    }
  }
}

/** Shown instead of Pay while a UTR is being checked. */
export function PaymentUnderCheck({ pending }) {
  return (
    <Card aria-live="polite">
      <div className="text-[16px] font-bold">Payment under check</div>
      <dl className="mt-3 grid gap-1.5 text-[13px]">
        <div><dt className="inline text-[var(--color-muted)]">UTR: </dt><dd className="inline font-bold">{pending.utr}</dd></div>
        <div><dt className="inline text-[var(--color-muted)]">Submitted: </dt><dd className="inline">{formatDateTime(pending.submitted_at)}</dd></div>
      </dl>
      <p className="mt-3 text-[13px] leading-[1.5]">
        {pending.provisional_active
          ? `Your plan is on until ${formatDateTime(pending.provisional_until)} while we check.`
          : 'Your plan turns on once the payment is approved.'}
      </p>
    </Card>
  );
}

export default function UpiPay({ price }) {
  const router = useRouter();
  const toast = useToast();
  const { createUpiOrder, submitUpiUtr } = useUpiMutations();
  const [busy, setBusy] = useState(false);
  const [order, setOrder] = useState(null);
  const [utr, setUtr] = useState('');
  const [error, setError] = useState(null); // { code, message }
  const queryClient = useQueryClient();

  // Review fix 2026-12-05: useUpiMutations only reloads on success. When the
  // server says a check is already pending (e.g. sent from the app), reload the
  // subscription too, so the plans page swaps this panel for "Payment under check".
  const fail = (res) => {
    const code = upiErrorCode(res);
    setError({ code, message: upiErrorMessage(res) });
    if (shouldRefreshSubscription(code)) queryClient.invalidateQueries({ queryKey: ['subscription'] });
  };

  const start = async () => {
    if (busy) return;
    setBusy(true);
    setError(null);
    const res = await createUpiOrder();
    setBusy(false);
    if (res?.success) {
      setOrder(res.data);
      setUtr('');
    } else {
      fail(res);
    }
  };

  const submit = async () => {
    if (busy || !isValidUtr(utr)) return;
    setBusy(true);
    setError(null);
    const res = await submitUpiUtr(order.order_ref, cleanUtr(utr));
    if (res?.success) {
      toast.success('Payment submitted. We are checking it.');
      router.push('/subscription');
      return;
    }
    setBusy(false);
    fail(res);
  };

  const copy = async () => {
    const ok = await copyText(order.upi_id);
    if (ok) toast.success('UPI ID copied');
    else toast.error('Could not copy. Select the UPI ID and copy it by hand.');
  };

  const errorBox = error && (
    <div role="alert" className="rounded-[var(--radius-portal)] px-4 py-3 text-[13px]" style={{ background: 'var(--color-danger-tint)', color: 'var(--color-danger)' }}>
      {error.message}
      {/* Expired, already used or missing order: the QR on screen is dead, so offer a fresh one. */}
      {isDeadOrderCode(error.code) && (
        <div className="mt-2"><Button size="sm" variant="outline" onClick={() => { setOrder(null); setError(null); }}>Start again</Button></div>
      )}
    </div>
  );

  if (!order) {
    return (
      <>
        <Button size="md" fullWidth loading={busy} disabled={busy} onClick={start}>{`Pay ${formatMoney(price)}`}</Button>
        {errorBox}
      </>
    );
  }

  const amount = formatMoney(order.amount);
  return (
    <div className="grid gap-4 mt-1" aria-live="polite">
      <div className="grid justify-items-center gap-2">
        {/* White background so phone cameras read the QR in dark mode too. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={qrDataUri(order.qr_svg)} alt="UPI QR code" width={240} height={240} className="bg-white p-2 rounded-[12px] border border-[var(--color-line)]" />
        <div className="text-[13px] font-bold text-center">Scan with any UPI app (GPay, PhonePe, Paytm, BHIM)</div>
      </div>
      <dl className="grid gap-1.5 text-[13.5px]">
        <div><dt className="inline text-[var(--color-muted)]">Amount: </dt><dd className="inline font-bold">{amount}</dd></div>
        <div className="flex items-center gap-2 flex-wrap">
          <dt className="text-[var(--color-muted)]">UPI ID:</dt>
          <dd className="font-bold break-all">{order.upi_id}</dd>
          <Button size="sm" variant="outline" type="button" onClick={copy} aria-label="Copy UPI ID">Copy</Button>
        </div>
        <div><dt className="inline text-[var(--color-muted)]">Payee: </dt><dd className="inline">{order.payee_name}</dd></div>
      </dl>
      <a href={order.upi_uri} className="sm:hidden text-center text-[13.5px] font-bold text-white rounded-[var(--radius-pill)] px-4 py-3" style={{ background: 'var(--color-primary)' }}>
        Open UPI app
      </a>
      <p className="text-[12.5px] leading-[1.5] rounded-[var(--radius-portal)] px-3 py-2" style={{ background: 'var(--color-warning-tint)', color: 'var(--color-warning-text)' }}>
        {`Pay exactly ${amount}. If the amount is changed, the payment will be rejected and the plan turned off.`}
      </p>
      <Input
        label="UTR / UPI Ref No."
        name="utr"
        inputMode="numeric"
        autoComplete="off"
        value={utr}
        onChange={(e) => setUtr(cleanUtr(e.target.value).slice(0, 12))}
        hint="Find the 12-digit UTR / UPI Ref No. in your UPI app's payment details."
        placeholder="12 digits"
      />
      {errorBox}
      <Button size="md" fullWidth loading={busy} disabled={busy || !isValidUtr(utr)} onClick={submit}>Submit payment</Button>
    </div>
  );
}
