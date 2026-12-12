"use client";
import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, type PayMethod } from "@/lib/api";
import { useCan, useMe } from "@/hooks/useMe";
import { ErrorNote, Loading } from "@/components/ui";
import { ALink, ASIDE_CARD, CheckRow, FIELD_INPUT, FIELD_LABEL, FORM_ASIDE, FORM_COLS, FORM_MAIN, FormSection, HINT, NoAccess, Page, TitleBlock, btnClass } from "@/components/work";
import { formatPaise, rupeesToPaise } from "@/lib/money";
import { billNo } from "@/lib/moneyUi";
import { fmtDate, fmtTime } from "@/lib/dates";

type Tab = "utr" | "cash" | "card" | "part";
const TABS: { v: Tab; label: string }[] = [{ v: "utr", label: "UPI with UTR" }, { v: "cash", label: "Cash" }, { v: "card", label: "Card or other" }, { v: "part", label: "Part payment" }];
const check = <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12l5 5 9-10" /></svg>;

function Record() {
  const router = useRouter(); const qc = useQueryClient();
  const can = useCan(); const { data: me } = useMe();
  const fromUrl = useSearchParams().get("bill") ?? "";
  const [picked, setPicked] = useState("");
  const [tab, setTab] = useState<Tab>("utr");
  const [utr, setUtr] = useState(""); const [got, setGot] = useState(""); const [how, setHow] = useState<"card" | "bank" | "cheque">("card"); const [ref, setRef] = useState("");
  const [partAmt, setPartAmt] = useState(""); const [partBy, setPartBy] = useState<"cash" | "upi">("cash"); const [partUtr, setPartUtr] = useState(""); const [promise, setPromise] = useState("");
  const allowed = can("payments.record");
  // Opened bare: list the unpaid bills and open the one waiting on a customer-typed UTR first, so the whole flow shows.
  const unpaid = useQuery({ queryKey: ["bills", "unpaid"], queryFn: () => api.bills({ unpaid: "1" }), enabled: allowed && !fromUrl });
  const list = unpaid.data ?? [];
  const billId = fromUrl || picked || (list.find((x) => (x.pendingCount ?? 0) > 0) ?? list[0])?.id || "";
  const bq = useQuery({ queryKey: ["bill", billId], queryFn: () => api.bill(billId), enabled: allowed && !!billId });
  const utrUsed = useQuery({ queryKey: ["utr-check", utr], queryFn: () => api.utrCheck(utr), enabled: /^\d{12}$/.test(utr) });
  const done = async () => { for (const k of ["bill", "bills", "payments", "udhaar", "today"]) await qc.invalidateQueries({ queryKey: [k] }); router.push(`/app/bills/${billId}`); };
  /** Record, then confirm straight away when this person is allowed to confirm (cash confirms itself). */
  const save = useMutation({
    mutationFn: async (a: { method: PayMethod; amountPaise: number; utr?: string; ref?: string; promiseBy?: string }) => {
      const p = await api.recordPayment(billId, a);
      if (a.method !== "cash" && can("payments.confirm")) await api.confirmPayment(p.id);
    },
    onSuccess: done,
  });
  const confirm = useMutation({ mutationFn: (id: string) => api.confirmPayment(id), onSuccess: done });
  const reject = useMutation({ mutationFn: (id: string) => api.rejectPayment(id, "Money not received"), onSuccess: done });

  if (!allowed) return <Page><NoAccess need="Record payment" phone="Recording payments is for the owner, manager and accountant. Ask the owner if you need it. Roles are set in Staff and roles." role={me?.role.name} person={me?.user.name} /></Page>;
  if (!billId && (unpaid.isLoading || unpaid.error)) return <Page><TitleBlock title="Record payment" subtitle="Pick the bill the money is for." />{unpaid.isLoading && <Loading />}<ErrorNote error={unpaid.error} /></Page>;
  if (!billId) {
    return (
      <Page>
        <TitleBlock title="Record payment" subtitle="Pick the bill the money is for."><ALink href="/app/bills">All bills</ALink></TitleBlock>
        {unpaid.isLoading && <Loading />}<ErrorNote error={unpaid.error} />
        <ul className="m-0 flex list-none flex-col gap-2 p-0">
          {(unpaid.data ?? []).map((b) => <li key={b.id}><Link href={`/app/payments/record?bill=${b.id}`} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-white px-4 py-3 no-underline"><span className="font-mono text-sm font-semibold">{billNo(b.number, b.issuedAt)}</span><span className="font-semibold">{b.customer?.name}</span><span className="tabular-nums">{formatPaise(b.balancePaise)} due</span></Link></li>)}
          {unpaid.data?.length === 0 && <li className="rounded-2xl border border-line bg-white px-4 py-8 text-center text-ink-2">Nothing is waiting for money. Nice.</li>}
        </ul>
      </Page>
    );
  }
  if (bq.isLoading) return <Loading />;
  const b = bq.data;
  if (!b) return <ErrorNote error={bq.error ?? new Error("Bill not found")} />;
  const pending = (b.payments ?? []).filter((p) => p.status === "pending");
  const pend = pending[0];
  const hasPending = !!pend;
  const due = b.balancePaise - pending.reduce((s, p) => s + p.amountPaise, 0); // still collectable
  const amtDue = hasPending ? pend!.amountPaise : due;
  const v = b.job?.vehicle;
  const car = [v?.make, v?.model].filter(Boolean).join(" ");
  const gotP = rupeesToPaise(got) ?? 0; const change = Math.max(0, gotP - due);
  const partP = rupeesToPaise(partAmt) ?? 0; const rest = Math.max(0, due - partP);
  const partOk = partP > 0 && partP < due && (partBy === "cash" || /^\d{12}$/.test(partUtr));
  const open = b.status === "issued" && due + (hasPending ? pend!.amountPaise : 0) > 0;
  const tabsList = hasPending ? TABS : TABS.map((t) => t);
  const roleNote = me?.role.key === "accountant" ? "You are signed in as Accountant: you can confirm and reject payments, not change the job or the bill." : me?.role.key === "manager" ? "Managers can record and confirm payments." : "Only people with the payments permission can confirm money. Every confirmation is saved in the audit log.";
  const btnP = btnClass("primary", "w-fit");
  const err = save.error ?? confirm.error ?? reject.error;
  return (
    <Page>
      <TitleBlock title="Record payment" subtitle="Match the money with your bank app, then confirm. Nothing is marked paid until you do.">
        <ALink href={`/app/bills/${b.id}`}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6" /></svg>Back to bill</ALink>
      </TitleBlock>
      {!fromUrl && list.length > 1 && (
        <div className="flex flex-wrap items-center gap-2.5"><label htmlFor="pick-bill" className={FIELD_LABEL}>Bill</label>
          <select id="pick-bill" value={billId} onChange={(e) => setPicked(e.target.value)} className={`${FIELD_INPUT} max-w-sm`}>{list.map((x) => <option key={x.id} value={x.id}>{billNo(x.number, x.issuedAt)} · {x.customer?.name} · {formatPaise(x.balancePaise)} due</option>)}</select></div>
      )}
      {!open && <p role="status" className="m-0 rounded-xl bg-[#d8f3e1] px-4 py-3 font-semibold text-ok">Nothing is due on this bill.</p>}
      <div className={FORM_COLS}>
        <div className={FORM_MAIN}>
          <div role="tablist" aria-label="How was it paid" className="flex flex-wrap gap-0.5 self-start rounded-full border border-line bg-[#f2efe8] p-[3px]">
            {tabsList.map((t) => <button key={t.v} type="button" role="tab" aria-selected={tab === t.v} onClick={() => setTab(t.v)} className={`min-h-10 cursor-pointer rounded-full border-0 px-4 text-sm font-[650] text-ink ${tab === t.v ? "bg-white shadow-sm" : "bg-transparent"}`}>{t.label}</button>)}
          </div>
          {open && tab === "utr" && (
            <FormSection title={hasPending ? "Customer typed this on the payment link" : "UPI payment"}>
              {hasPending && (
                <div className="flex flex-col gap-1 rounded-xl bg-[#fdf0c8] px-4 py-3"><span className="font-mono text-2xl font-semibold tracking-wide text-[#7a4b05]">{pend!.utr}</span><span className="text-sm text-[#7a4b05]">{b.customer?.name} · {pend!.createdAt ? `${fmtTime(pend!.createdAt)} ` : ""}· says they paid {formatPaise(pend!.amountPaise)}</span></div>
              )}
              <div className="flex flex-col gap-2"><span className="text-sm font-semibold">Check in your bank app</span>
                <ul className="m-0 flex list-none flex-col gap-1.5 p-0 text-[15px]"><CheckRow ok>Credit of {formatPaise(amtDue)}{b.payUrl || me?.garage.upiId ? ` in ${me?.garage.upiId ?? "your account"}` : ""}</CheckRow><CheckRow ok>UTR in the bank app is the same as below</CheckRow><CheckRow ok>Time is after the bill was sent</CheckRow></ul></div>
              <div className="flex flex-col gap-1.5"><label htmlFor="utr" className={FIELD_LABEL}>UTR number from your bank app</label>
                <input id="utr" inputMode="numeric" maxLength={12} value={hasPending ? pend!.utr ?? "" : utr} readOnly={hasPending} onChange={(e) => setUtr(e.target.value.replace(/\D/g, ""))} className={`${FIELD_INPUT} font-mono`} />
                <span className={HINT}>12 digits. {(hasPending ? pend!.utr?.length ?? 0 : utr.length)} of 12 typed.</span></div>
              {!hasPending && utrUsed.data?.used && utrUsed.data.payment?.bill && (
                <div role="alert" className="flex gap-3 rounded-xl bg-[#fde0dc] px-4 py-3 text-[#9b1c1c]"><div className="flex flex-col gap-0.5"><span className="font-bold">If the number was used before</span><span className="text-sm">This UTR was already used on {billNo(utrUsed.data.payment.bill.number, utrUsed.data.payment.bill.issuedAt)} ({utrUsed.data.payment.bill.customer?.name}, {fmtDate(utrUsed.data.payment.createdAt).replace(/ \d{4}$/, "")}). One UTR can pay only one bill. Check the bank app again.</span></div></div>
              )}
              <ErrorNote error={err} />
              <div className="flex flex-wrap gap-2.5">
                {hasPending ? <>
                  {can("payments.confirm") && <button type="button" className={btnP} disabled={confirm.isPending} onClick={() => confirm.mutate(pend!.id)}>{check}Confirm payment of {formatPaise(amtDue)}</button>}
                  {can("payments.confirm") && <button type="button" className={btnClass("secondary")} disabled={reject.isPending} onClick={() => reject.mutate(pend!.id)}>Reject, money not received</button>}
                </> : <button type="button" className={btnP} disabled={save.isPending || utr.length !== 12 || !!utrUsed.data?.used} onClick={() => save.mutate({ method: "upi", amountPaise: due, utr })}>{check}Confirm payment of {formatPaise(due)}</button>}
              </div>
              {hasPending && <span className={HINT}>Rejecting tells the customer the money did not arrive, so they can check the number and try again.</span>}
            </FormSection>
          )}
          {open && tab === "cash" && (
            <FormSection title="Cash">
              <div className="grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-3.5">
                <div className="flex flex-col gap-1.5"><label htmlFor="cash-got" className={FIELD_LABEL}>Cash received (₹)</label><input id="cash-got" inputMode="decimal" value={got} onChange={(e) => setGot(e.target.value)} placeholder={String(due / 100)} className={FIELD_INPUT} /><span className={HINT}>What the customer handed over.</span></div>
                <div className="flex flex-col gap-1.5"><span className={FIELD_LABEL}>Change to return</span><div className="flex h-11 items-center rounded-[10px] bg-[#f2efe8] px-3 text-lg font-bold tabular-nums">{formatPaise(change)}</div><span className={HINT}>{gotP > due ? `Worked out for you: ${formatPaise(gotP)} minus ${formatPaise(due)}.` : "Worked out for you."}</span></div>
              </div>
              <div className="rounded-xl bg-[#f2efe8] px-4 py-3 text-sm text-ink-2">This cash is added to today’s drawer and counted in the daily hisab.</div>
              <ErrorNote error={err} />
              <button type="button" className={btnP} disabled={save.isPending || (got !== "" && gotP < due)} onClick={() => save.mutate({ method: "cash", amountPaise: due })}>{check}Confirm cash {formatPaise(due)}</button>
            </FormSection>
          )}
          {open && tab === "card" && (
            <FormSection title="Card or other">
              <div className="grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-3.5">
                <div className="flex flex-col gap-1.5"><label htmlFor="card-how" className={FIELD_LABEL}>Method</label><select id="card-how" value={how} onChange={(e) => setHow(e.target.value as "card" | "bank" | "cheque")} className={FIELD_INPUT}><option value="card">Card machine</option><option value="bank">Bank transfer (NEFT, IMPS)</option><option value="cheque">Cheque</option></select></div>
                <div className="flex flex-col gap-1.5"><label htmlFor="card-ref" className={FIELD_LABEL}>Reference or slip number</label><input id="card-ref" value={ref} onChange={(e) => setRef(e.target.value)} placeholder="Last 4 digits or cheque number" className={FIELD_INPUT} /><span className={HINT}>Optional. Helps your accountant match the bank statement.</span></div>
              </div>
              <ErrorNote error={err} />
              <button type="button" className={btnP} disabled={save.isPending} onClick={() => save.mutate({ method: how === "card" ? "card" : "bank", amountPaise: due, ref: ref ? `${how}: ${ref}` : how })}>{check}Confirm payment of {formatPaise(due)}</button>
            </FormSection>
          )}
          {open && tab === "part" && (
            <FormSection title="Part payment">
              <div className="grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-3.5">
                <div className="flex flex-col gap-1.5"><label htmlFor="part-amt" className={FIELD_LABEL}>Paying now (₹)</label><input id="part-amt" inputMode="decimal" value={partAmt} onChange={(e) => setPartAmt(e.target.value)} placeholder="0" className={FIELD_INPUT} /><span className={HINT}>Cash or UPI, any amount below the bill.</span></div>
                <div className="flex flex-col gap-1.5"><label htmlFor="part-by" className={FIELD_LABEL}>Paid by</label><select id="part-by" value={partBy} onChange={(e) => setPartBy(e.target.value as "cash" | "upi")} className={FIELD_INPUT}><option value="cash">Cash</option><option value="upi">UPI (add UTR next)</option></select></div>
              </div>
              {partBy === "upi" && <div className="flex flex-col gap-1.5"><label htmlFor="part-utr" className={FIELD_LABEL}>UTR number from your bank app</label><input id="part-utr" inputMode="numeric" maxLength={12} value={partUtr} onChange={(e) => setPartUtr(e.target.value.replace(/\D/g, ""))} className={`${FIELD_INPUT} font-mono`} /></div>}
              <div className="flex items-center justify-between gap-3 rounded-xl bg-[#fde0dc] px-4 py-3 text-[#9b1c1c]"><div className="flex flex-col"><span className="font-bold">Rest goes to udhaar</span><span className="text-sm">{b.customer?.name} will owe this. A reminder goes out on the schedule you set.</span></div><span className="font-heading text-2xl font-bold tabular-nums">{formatPaise(rest)}</span></div>
              <div className="flex flex-col gap-1.5"><label htmlFor="part-due" className={FIELD_LABEL}>Customer promises to pay by</label><input id="part-due" type="date" value={promise} onChange={(e) => setPromise(e.target.value)} className={FIELD_INPUT} /><span className={HINT}>Shown in the udhaar ledger.</span></div>
              <ErrorNote error={err} />
              <button type="button" className={btnP} disabled={save.isPending || !partOk} onClick={() => save.mutate({ method: partBy, amountPaise: partP, utr: partBy === "upi" ? partUtr : undefined, promiseBy: promise || undefined })}>{check}Confirm {formatPaise(partP)} and add {formatPaise(rest)} to udhaar</button>
            </FormSection>
          )}
        </div>
        <aside className={FORM_ASIDE}>
          <section className={ASIDE_CARD}>
            <h2 className="m-0 font-sans text-[17px] font-[650] tracking-normal">Bill</h2>
            <Link href={`/app/bills/${b.id}`} className="font-mono text-sm font-semibold">{billNo(b.number, b.issuedAt)}</Link>
            <span className="text-base font-semibold">{b.customer?.name}</span>
            <span className="text-sm text-ink-2">{[car, v?.plate, b.job ? `Job J-${b.job.number}` : null].filter(Boolean).join(" · ")}</span>
            <div className="flex justify-between border-t border-line pt-2.5 text-[15px]"><span>Taxable + GST</span><span className="tabular-nums">{formatPaise(b.subtotalPaise)} + {formatPaise(b.taxPaise)}</span></div>
            <div className="flex justify-between text-lg font-bold"><span>Total due</span><span className="tabular-nums">{formatPaise(b.balancePaise)}</span></div>
            <span className={HINT}>UPI goes straight to {me?.garage.upiId ?? "your UPI ID"}. KEPLIX takes ₹0.</span>
          </section>
          <span className={HINT}>{roleNote}</span>
        </aside>
      </div>
    </Page>
  );
}
export default function RecordPaymentPage() { return <Suspense fallback={<Loading />}><Record /></Suspense>; }
