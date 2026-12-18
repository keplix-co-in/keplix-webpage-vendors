"use client";
import { use, useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { ErrorNote, Loading } from "@/components/ui";
import { useCan, useMe } from "@/hooks/useMe";
import { ALink, Btn, Chip, NoAccess, Page, Section, TABLE_HEAD, TABLE_ROW, TableShell, btnClass } from "@/components/work";
import { Ico, ICON, StepHeader, JobColumns, RailCard } from "@/components/steps";
import { MoneySplit, toSplit, type SplitText } from "@/components/jobflow/MoneySplit";
import { APPROVAL_TEXT, approvalOf, billTotals, isBillable, rupees, udhaarProblem } from "@/lib/jobflow";
import { todayIST } from "@/lib/dates";
import { steps } from "@/lib/steps";
import { UtrField, useUtrUsed, validUtr } from "@/components/jobflow/UtrField";

const ZERO: SplitText = { cash: "", upi: "", card: "", udhaar: "" };

/** Step 3 of 4 (canvas JobBill): the lines the customer approved, the payment split, then Generate bill and Go to handover. */
export default function JobBillPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const can = useCan(); const me = useMe().data; const qc = useQueryClient();
  const allowed = can("bills.create");
  const q = useQuery({ queryKey: ["job", id], queryFn: () => api.job(id), enabled: allowed });
  const billId = q.data?.bill?.id;
  const bq = useQuery({ queryKey: ["bill", billId], queryFn: () => api.bill(billId!), enabled: !!billId });
  const estQ = useQuery({ queryKey: ["estimate", id], queryFn: () => steps.estimate(id), enabled: allowed, retry: false });
  const [text, setText] = useState<SplitText>(ZERO); const [due, setDue] = useState("");
  const [err, setErr] = useState<unknown>(null);
  const [utr, setUtr] = useState("");
  const split = toSplit(text);
  const problem = udhaarProblem(split, due, todayIST());
  const utrUsed = useUtrUsed(utr);
  const utrBad = split.upi > 0 && (!validUtr(utr) || utrUsed);
  const gen = useMutation({
    mutationFn: async (total: number) => {
      if (!(split.cash + split.upi + split.card + split.udhaar <= total)) throw new Error("The payment boxes add up to more than the bill.");
      // checked before makeBill: once the bill exists it cannot be made again, so a bad UTR must stop here
      if (split.upi > 0 && !validUtr(utr)) throw new Error("Enter the 12 digit UTR for the UPI payment.");
      const { bill } = await api.makeBill(id);
      for (const m of ["cash", "upi", "card"] as const) if (split[m] > 0) {
        const p = await api.recordPayment(bill.id, { method: m, amountPaise: split[m], ...(m === "upi" ? { utr } : {}) });
        if (m !== "cash" && can("payments.confirm")) await api.confirmPayment(p.id);
      }
      if (split.udhaar > 0) await api.recordPayment(bill.id, { method: "udhaar", amountPaise: split.udhaar, dueDate: due });
      return bill;
    },
    onMutate: () => setErr(null),
    onError: setErr,
    // also after a failure: the bill and some payments may already be saved, so show them and do not take cash twice
    onSettled: () => Promise.all(["job", "bill", "bills", "udhaar", "payments"].map((k) => qc.invalidateQueries({ queryKey: [k] }))),
  });
  if (!allowed) return <Page><NoAccess need="Create bills" role={me?.role.name} person={me?.user.name} phone="Mechanics tell the counter when the work is done. The owner or manager makes the bill. Roles are set in Staff and roles." /></Page>;
  if (q.isLoading) return <Loading />;
  const j = q.data;
  if (!j) return <ErrorNote error={q.error ?? new Error("Job not found")} />;
  const regular = me?.garage.gstType === "regular";
  const lines = (j.lines ?? []).filter((l) => isBillable(approvalOf(l)));
  const skipped = (j.lines ?? []).filter((l) => !isBillable(approvalOf(l)));
  const bill = bq.data;
  const t = bill ? { labour: 0, parts: 0, discount: 0, taxable: bill.subtotalPaise, cgst: bill.cgstPaise ?? 0, sgst: bill.sgstPaise ?? 0, roundOff: 0, total: bill.totalPaise } : billTotals(j.lines ?? [], estQ.data?.estimate?.discountPaise ?? 0, regular);
  const grid = "grid-cols-[minmax(0,2.4fr)_minmax(0,.9fr)_50px_minmax(0,1.1fr)]";
  const money = (p: number) => rupees(p);
  // advance already with the garage is put on the bill by the server, so only the rest is collected here
  const advance = bill ? 0 : Math.min(j.advanceUnappliedPaise ?? 0, t.total);
  const toCollect = t.total - advance;

  return (
    <Page>
      <StepHeader job={j} title="Bill" active="bill" chip={<Chip tone={bill ? "done" : "received"}>{bill ? `Bill #${bill.number}` : "Not generated yet"}</Chip>}
        sub="Step 3 of 4" />
      <ErrorNote error={err} />
      <JobColumns rail={<>
          <RailCard next={bill ? "Hand the car over." : "Take the payment, then generate the bill."}>
            {([["Labour", t.labour], ["Parts", t.parts], ["Discount", t.discount], ["Taxable value", t.taxable], ...(regular ? [["CGST", t.cgst], ["SGST", t.sgst]] : []), ["Round-off", t.roundOff]] as [string, number][]).filter(([k, v]) => !(bill && (k === "Labour" || k === "Parts" || k === "Discount") && !v)).map(([k, v]) => <div key={k} className="flex justify-between gap-3 text-[15px]"><span>{k}</span><span className="tabular-nums">{money(v)}</span></div>)}
            <div className="flex justify-between gap-3 border-t border-line pt-2.5 text-[15px] font-bold"><span>Total to pay</span><span className="tabular-nums">{money(t.total)}</span></div>
            {advance > 0 && <>
              <div className="flex justify-between gap-3 text-[15px]"><span>Advance already paid</span><span className="tabular-nums">−{money(advance)}</span></div>
              <div className="flex justify-between gap-3 text-[15px] font-bold"><span>Collect now</span><span className="tabular-nums">{money(toCollect)}</span></div>
            </>}
            <span className="text-[13px] leading-[1.45] text-muted">The bill number is given when you generate it. After that, lines and amounts are locked. A change later needs a credit note.</span>
            <div className="flex flex-col gap-2.5">
              {!bill && <Btn disabled={gen.isPending || lines.length === 0 || !!problem || utrBad} onClick={() => gen.mutate(toCollect)}><Ico d={ICON.check} />{gen.isPending ? "Generating…" : "Generate bill"}</Btn>}
              {bill ? <Link href={`/app/jobs/${id}/handover`} className={btnClass("primary")}>Go to handover<Ico d="M5 12h14M13 6l6 6-6 6" /></Link> : <span aria-disabled className={`${btnClass("secondary")} pointer-events-none opacity-50`}>Go to handover</span>}
              <span className="text-[13px] text-muted">First tap Generate bill. Then tap Go to handover (step 4). A job cannot close until its bill is paid or put on Udhaar.</span>
            </div>
          </RailCard>
          <ALink href="/app/bills/new">Bill without a job (counter sale)</ALink>
      </>}>
          <Section id="bill-items" title="Items on the bill" aside={<span className="font-normal text-ink-2">{regular ? "Tax invoice (Regular GST)" : "Bill"}</span>}>
            <TableShell label="Bill items" minW={520}>
              <div role="row" className={`${TABLE_HEAD} ${grid}`}><span role="columnheader">Item</span><span role="columnheader">Type</span><span role="columnheader">Qty</span><span role="columnheader" className="text-right">Amount</span></div>
              {lines.map((l) => <div role="row" key={l.id} className={`${TABLE_ROW} ${grid} text-[15px]`}><span role="cell" className="font-semibold">{l.name}</span><span role="cell" className="capitalize">{l.kind}</span><span role="cell" className="tabular-nums">{l.qty}</span><span role="cell" className="text-right font-semibold tabular-nums">{money(l.totalPaise ?? 0)}</span></div>)}
              {lines.length === 0 && <div className="px-4 py-6 text-center text-sm text-ink-2">No approved lines yet.</div>}
            </TableShell>
            <span className="text-[13px] text-muted">These lines come from Estimate and work. Only lines the customer approved are here.{skipped.length ? ` ${skipped.map((l) => `${l.name}: ${APPROVAL_TEXT[approvalOf(l)].toLowerCase()}`).join(". ")}.` : ""} <Link href={`/app/jobs/${id}`} className="underline">Change lines on the job card</Link>.</span>
          </Section>
          {bill ? (
            <Section id="bill-pay" title="Payment" aside={<span className="font-normal text-ink-2">Bill #{bill.number} is generated</span>}>
              <div className="flex flex-wrap justify-between gap-3 rounded-xl px-4 py-3 text-[15px]" style={{ background: bill.balancePaise === 0 ? "#e8f7ee" : "#fdf0c8" }}><span>Paid {money(bill.paidPaise)} of {money(bill.totalPaise)}</span><b style={{ color: bill.balancePaise === 0 ? "#135c32" : "#7a4b05" }}>{bill.balancePaise === 0 ? "balance ₹0" : `${money(bill.balancePaise)} still to pay`}</b></div>
              <div className="flex flex-wrap gap-2.5"><ALink href={`/app/bills/${bill.id}`}>Open bill</ALink><ALink href={`/app/bills/${bill.id}`}>Record payment</ALink></div>
            </Section>
          ) : (
            <Section id="bill-pay" title="Payment" aside={<span className="font-normal text-ink-2">Part payment is fine. Leave a box at 0 if it was not used</span>}>
              <MoneySplit text={text} onChange={setText} total={toCollect} dueDate={due} onDue={setDue} customer={j.customer?.name} upiId={me?.garage.upiId} modes={me?.garage.payModes} problem={problem} />
              {split.upi > 0 && <UtrField value={utr} onChange={setUtr} used={utrUsed} />}
              <span className="text-[13px] text-muted">Example: part UPI and the rest on Udhaar. The job can only close when the bill is fully paid or put on Udhaar.</span>
            </Section>
          )}
      </JobColumns>
    </Page>
  );
}
