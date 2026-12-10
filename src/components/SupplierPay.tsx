"use client";
import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api, type PayMode } from "@/lib/api";
import { formatPaise, rupeesToPaise } from "@/lib/money";
import { Button, ErrorNote, Field, Input, Select } from "@/components/ui";

/** Pay a supplier: amount, mode, reference. "Pay full" fills what is owed. Needs suppliers.pay (caller checks). */
export function SupplierPay({ supplierId, owedPaise }: { supplierId: string; owedPaise?: number }) {
  const qc = useQueryClient();
  const [amount, setAmount] = useState(""); const [mode, setMode] = useState<PayMode>("upi"); const [ref, setRef] = useState("");
  const pay = useMutation({
    mutationFn: () => api.paySupplier(supplierId, { amountPaise: rupeesToPaise(amount) ?? 0, mode, ...(ref ? { ref } : {}) }),
    onSuccess: () => { setAmount(""); setRef(""); for (const k of ["supplier", "suppliers", "purchases", "purchase", "cash"]) void qc.invalidateQueries({ queryKey: [k] }); },
  });
  const full = (owedPaise ?? 0) > 0;
  return (
    <form className="flex flex-col gap-3" onSubmit={(e) => { e.preventDefault(); pay.mutate(); }}>
      <div className="grid gap-3 sm:grid-cols-3">
        <Field label="Amount (₹)"><Input required inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} /></Field>
        <Field label="Paid by"><Select value={mode} onChange={(e) => setMode(e.target.value as PayMode)}><option value="upi">UPI</option><option value="cash">Cash</option><option value="bank">Bank</option><option value="cheque">Cheque</option></Select></Field>
        <Field label="Reference"><Input value={ref} onChange={(e) => setRef(e.target.value)} placeholder={mode === "upi" ? "UTR" : ""} /></Field>
      </div>
      <div className="flex flex-wrap items-center gap-2.5">
        {full && <Button variant="ghost" onClick={() => setAmount(String((owedPaise ?? 0) / 100))}>Fill full {formatPaise(owedPaise)}</Button>}
        <Button type="submit" disabled={pay.isPending || !amount}>Record payment</Button>
      </div>
      <ErrorNote error={pay.error} />
      <span className="text-[13px] text-muted">Paid from the garage account. Garage OS does not touch the money.</span>
    </form>
  );
}
