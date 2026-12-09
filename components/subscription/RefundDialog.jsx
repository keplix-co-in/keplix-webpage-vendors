'use client';

import { useState } from 'react';
import Modal from '@/components/ui/Modal';
import Button from '@/components/ui/Button';
import { Textarea } from '@/components/ui/Field';
import { useToast } from '@/components/ui/Toast';
import { useUpiMutations } from '@/lib/queries';

// Owner decision 2026-12-05: Keplix never refunds automatically; the owner
// reviews the request and sends the money by hand.
export default function RefundDialog({ payment, onClose }) {
  const toast = useToast();
  const { requestSubscriptionRefund } = useUpiMutations();
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const len = reason.trim().length;
  const valid = len >= 3 && len <= 500;

  const send = async () => {
    if (!valid || busy) return;
    setBusy(true);
    setError('');
    const res = await requestSubscriptionRefund(payment.id, reason.trim());
    setBusy(false);
    if (res?.success) {
      toast.success('Refund requested.');
      onClose();
    } else {
      setError(res?.error || 'Could not send the request. Please try again.');
    }
  };

  return (
    <Modal
      open={Boolean(payment)}
      onClose={onClose}
      title="Request refund"
      footer={
        <>
          <Button size="md" variant="outline" onClick={onClose}>Cancel</Button>
          <Button size="md" loading={busy} disabled={!valid || busy} onClick={send}>Send request</Button>
        </>
      }
    >
      <Textarea
        label="Reason (3 to 500 characters)"
        name="refund_reason"
        value={reason}
        maxLength={500}
        onChange={(e) => setReason(e.target.value)}
        error={error || undefined}
      />
      <p className="mt-3 text-[12px] text-[var(--color-muted)]">Refunds are reviewed by Keplix and sent manually to your account.</p>
    </Modal>
  );
}
