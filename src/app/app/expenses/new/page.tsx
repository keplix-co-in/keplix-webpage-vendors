"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, type PaidFrom } from "@/lib/api";
import { useCan, useMe } from "@/hooks/useMe";
import { ErrorNote } from "@/components/ui";
import { ASIDE_CARD, FIELD_INPUT, FIELD_LABEL, FORM_ASIDE, FORM_COLS, FORM_MAIN, FormSection, HINT, NoAccess, Page, TitleBlock, btnClass } from "@/components/work";
import { formatPaise, rupeesToPaise } from "@/lib/money";
import { todayIST } from "@/lib/dates";

const FROMS: { v: PaidFrom; label: string }[] = [{ v: "cash", label: "Cash drawer" }, { v: "bank", label: "Bank account" }, { v: "upi", label: "UPI" }, { v: "owner", label: "Owner’s pocket" }];
const pill = (on: boolean) => `min-h-10 rounded-full border px-4 text-sm font-semibold ${on ? "border-ink bg-ink text-paper" : "border-line-strong bg-white text-ink"}`;
const bad = "!border-bad !bg-[#fff8f7]";
const ico = (d: string) => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>;

export default function ExpenseNew() {
  const router = useRouter(); const qc = useQueryClient();
  const can = useCan(); const { data: me } = useMe();
  const allowed = can("expenses.create");
  const today = todayIST();
  const [amt, setAmt] = useState(""); const [date, setDate] = useState(today); const [cat, setCat] = useState(""); const [from, setFrom] = useState<PaidFrom>("cash");
  const [to, setTo] = useState(""); const [note, setNote] = useState(""); const [gst, setGst] = useState(false); const [gstin, setGstin] = useState(""); const [gstAmt, setGstAmt] = useState(""); const [repeat, setRepeat] = useState(false); const [photo, setPhoto] = useState("");
  const [tried, setTried] = useState(false); const [done, setDone] = useState("");
  const cats = useQuery({ queryKey: ["expense-categories"], queryFn: () => api.expenseCategories(), enabled: allowed });
  const todayList = useQuery({ queryKey: ["expenses", "today", today], queryFn: () => api.expenses({ from: today, to: today }), enabled: allowed });
  const amtP = rupeesToPaise(amt) ?? 0; const gstP = gst ? rupeesToPaise(gstAmt) ?? 0 : 0;
  const catId = cat || cats.data?.[0]?.id || "";
  const needApproval = amtP > (todayList.data?.approvalLimitPaise ?? 500000) && !can("roles.manage") && !can("cash.close");
  const gstinBad = gst && gstin !== "" && gstin.length !== 15;
  const amtBad = tried && amtP <= 0;
  const save = useMutation({
    mutationFn: (_again: boolean) => api.addExpenseFull({ categoryId: catId, amountPaise: amtP, paidFrom: from, paidTo: to.trim() || undefined, note: note.trim() || undefined, date: date !== today ? date : undefined, ...(gst ? { gstin: gstin || undefined, gstPaise: gstP || undefined } : {}), repeat: repeat || undefined }),
    onSuccess: async (r, again) => {
      for (const k of ["expenses", "cash", "daybook"]) await qc.invalidateQueries({ queryKey: [k] });
      if (again) { setAmt(""); setTo(""); setNote(""); setGstAmt(""); setTried(false); setDone(r.pendingApproval ? "Sent for approval. Add the next one." : "Saved. Add the next one."); } else router.push("/app/expenses");
    },
  });
  if (!allowed) return <Page><NoAccess need="Add expenses" phone="Expenses are for the owner, manager and accountant. Ask the owner if you need it. Roles are set in Staff and roles." role={me?.role.name} person={me?.user.name} /></Page>;
  const submit = (again: boolean) => { setTried(true); if (amtP <= 0 || !catId || gstinBad || (gst && gstP > amtP)) return; save.mutate(again); };
  const before = todayList.data?.totalPaise ?? 0;
  return (
    <Page>
      <div className="flex flex-col gap-3">
        <Link href="/app/expenses" className="inline-flex items-center gap-1 self-start text-sm font-semibold">{ico("M15 6l-6 6 6 6")}Expenses</Link>
        <TitleBlock title="Add expense" subtitle="Write down money that left the garage, with the bill, so the hisab and your GST input credit stay right." />
      </div>
      <div className={FORM_COLS}>
        <form className={FORM_MAIN} onSubmit={(e) => { e.preventDefault(); submit(false); }}>
          <FormSection title="The expense">
            <div className="grid grid-cols-[repeat(auto-fit,minmax(240px,1fr))] gap-3.5">
              <div className="flex flex-col gap-1.5"><label htmlFor="en-amt" className={FIELD_LABEL}>Amount paid (₹)</label><input id="en-amt" inputMode="decimal" value={amt} onChange={(e) => setAmt(e.target.value)} placeholder="0" aria-invalid={amtBad || undefined} className={`${FIELD_INPUT} ${amtBad ? bad : ""}`} />{amtBad && <span className="text-[13px] font-semibold text-bad">Enter the amount, for example 1200.</span>}<span className={HINT}>Total paid, with GST if any.</span></div>
              <div className="flex flex-col gap-1.5"><label htmlFor="en-date" className={FIELD_LABEL}>Date</label><input id="en-date" type="date" max={today} value={date} onChange={(e) => setDate(e.target.value)} className={FIELD_INPUT} /><span className={HINT}>Today. Change it if you are entering an old slip.</span></div>
            </div>
            <div className="flex flex-col gap-2"><span className={FIELD_LABEL}>What was it for?</span><div className="flex flex-wrap gap-2">{(cats.data ?? []).map((c) => <button key={c.id} type="button" aria-pressed={catId === c.id} onClick={() => setCat(c.id)} className={pill(catId === c.id)}>{c.name}</button>)}</div><span className={HINT}>Categories come from <Link href="/app/settings/garage" className="font-semibold">Expense categories</Link>, each with a monthly budget.</span></div>
            <div className="grid grid-cols-[repeat(auto-fit,minmax(240px,1fr))] gap-3.5">
              <div className="flex flex-col gap-1.5"><label htmlFor="en-to" className={FIELD_LABEL}>Paid to</label><input id="en-to" value={to} onChange={(e) => setTo(e.target.value)} placeholder="Shop or person" className={FIELD_INPUT} /><span className={HINT}>Supplier name. Saved for next time.</span></div>
              <div className="flex flex-col gap-1.5"><label htmlFor="en-note" className={FIELD_LABEL}>Note</label><input id="en-note" value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Coolant, 30 litres" className={FIELD_INPUT} /></div>
            </div>
            <div className="flex flex-col gap-2"><span className={FIELD_LABEL}>Paid from</span><div className="flex flex-wrap gap-2">{FROMS.map((p) => <button key={p.v} type="button" aria-pressed={from === p.v} onClick={() => setFrom(p.v)} className={pill(from === p.v)}>{p.label}</button>)}</div><span className={HINT}>Cash drawer lowers today’s closing cash. Bank and UPI do not. Owner’s pocket is noted as money the garage owes the owner.</span></div>
            <div className="flex flex-col gap-1.5"><span className={FIELD_LABEL}>Bill photo</span>
              <label htmlFor="en-photo" className="flex min-h-11 w-fit cursor-pointer items-center gap-2 rounded-[10px] border border-dashed border-line-strong bg-white px-4 text-sm font-semibold">{photo ? `Bill added, ${new Date().toLocaleDateString("en-IN", { day: "numeric", month: "short" })}` : "Take a photo or choose one"}</label>
              <input id="en-photo" type="file" accept="image/*" capture="environment" className="sr-only" onChange={(e) => setPhoto(e.target.files?.[0]?.name ?? "")} />
              <span className={HINT}>Optional, but your accountant will thank you.</span></div>
          </FormSection>
          <FormSection title="GST on this bill" hint="If the supplier gave you a GST bill, add it to claim input credit against your GST payable.">
            <div className="flex items-start gap-3"><input id="en-gst" type="checkbox" checked={gst} onChange={(e) => setGst(e.target.checked)} className="mt-1 size-5" /><div className="flex flex-col"><label htmlFor="en-gst" className="text-[15px] font-semibold">This bill has GST</label><span className={HINT}>Tick only if the bill shows the supplier’s GSTIN.</span></div></div>
            {gst && <>
              <div className="grid grid-cols-[repeat(auto-fit,minmax(240px,1fr))] gap-3.5">
                <div className="flex flex-col gap-1.5"><label htmlFor="en-gstin" className={FIELD_LABEL}>Supplier GSTIN</label><input id="en-gstin" maxLength={15} value={gstin} onChange={(e) => setGstin(e.target.value.toUpperCase())} placeholder="15 characters" aria-invalid={gstinBad || undefined} className={`${FIELD_INPUT} font-mono ${gstinBad ? bad : ""}`} />{gstinBad && <span className="text-[13px] font-semibold text-bad">A GSTIN has 15 characters. This one has {gstin.length}.</span>}<span className={HINT}>The first 2 digits are the state code, 06 is Haryana.</span></div>
                <div className="flex flex-col gap-1.5"><label htmlFor="en-gstamt" className={FIELD_LABEL}>GST amount on bill (₹)</label><input id="en-gstamt" inputMode="decimal" value={gstAmt} onChange={(e) => setGstAmt(e.target.value)} placeholder="0" className={FIELD_INPUT} /><span className={HINT}>Add CGST and SGST together. It becomes input credit.</span></div>
              </div>
              <div className="flex flex-wrap justify-between gap-2 rounded-xl bg-[#f2efe8] px-4 py-3 text-sm"><span>Taxable value <b>{formatPaise(Math.max(0, amtP - gstP))}</b> + GST <b>{formatPaise(gstP)}</b></span><span>Input credit: <b>{formatPaise(gstP)}</b></span></div>
            </>}
          </FormSection>
          <FormSection title="Repeat every month" hint="For rent and other fixed bills, so you do not have to type them again.">
            <div className="flex items-start gap-3"><input id="en-rec" type="checkbox" checked={repeat} onChange={(e) => setRepeat(e.target.checked)} className="mt-1 size-5" /><div className="flex flex-col"><label htmlFor="en-rec" className="text-[15px] font-semibold">Repeat this expense</label><span className={HINT}>Every month on the {Number(date.slice(8))}{["th", "st", "nd", "rd"][(Number(date.slice(8)) % 100 > 10 && Number(date.slice(8)) % 100 < 14) || Number(date.slice(8)) % 10 > 3 ? 0 : Number(date.slice(8)) % 10]}. We add it on the same date each month and ask you to confirm.</span></div></div>
            <div className="flex flex-col gap-1.5"><label htmlFor="en-how" className={FIELD_LABEL}>How often</label><select id="en-how" disabled={!repeat} className={FIELD_INPUT} defaultValue="m"><option value="m">Every month on the {Number(date.slice(8))}{["th", "st", "nd", "rd"][(Number(date.slice(8)) % 100 > 10 && Number(date.slice(8)) % 100 < 14) || Number(date.slice(8)) % 10 > 3 ? 0 : Number(date.slice(8)) % 10]}</option></select><span className={HINT}>Only used when Repeat is ticked.</span></div>
          </FormSection>
          {needApproval && <div role="status" className="flex gap-3 rounded-2xl bg-[#fdf0c8] px-4 py-3.5 text-[#7a4b05]"><div className="flex flex-col gap-0.5"><b>Needs the Owner’s OK</b><span className="text-sm">Expenses above {formatPaise(todayList.data?.approvalLimitPaise ?? 500000)} added by a Manager go to the owner for approval before they count in the hisab.</span></div></div>}
          <ErrorNote error={save.error} />
          {done && <p role="status" className="m-0 text-sm font-semibold text-ok">{done}</p>}
          <div className="flex flex-wrap items-center gap-3">
            <button type="submit" className={btnClass("primary")} disabled={save.isPending}>{ico("M5 12l5 5 9-10")}{needApproval ? "Send for approval" : "Save expense"}</button>
            <button type="button" className={btnClass("secondary")} disabled={save.isPending} onClick={() => submit(true)}>Save and add another</button>
            <Link href="/app/expenses" className={btnClass("secondary")}>Cancel</Link>
          </div>
        </form>
        <aside className={FORM_ASIDE}>
          <section className={ASIDE_CARD}>
            <h2 className="m-0 font-sans text-[17px] font-[650] tracking-normal">What happens on save</h2>
            <div className="flex justify-between gap-3 text-sm"><span className="text-ink-2">Today’s expenses</span><b className="tabular-nums">{formatPaise(before)} to {formatPaise(before + (date === today && !needApproval ? amtP : 0))}</b></div>
            <div className="flex justify-between gap-3 text-sm"><span className="text-ink-2">Cash drawer</span><b>{from === "cash" && amtP > 0 ? `− ${formatPaise(amtP)}` : `No change${from === "cash" ? "" : ` (${FROMS.find((f) => f.v === from)!.label.toLowerCase()})`}`}</b></div>
            <div className="flex justify-between gap-3 text-sm"><span className="text-ink-2">GST input credit</span><b className="tabular-nums">{formatPaise(gstP)}</b></div>
            <div className="flex justify-between gap-3 text-sm"><span className="text-ink-2">Consumables budget</span><b>{(() => { const c = cats.data?.find((x) => x.id === catId); return c && /consum/i.test(c.name) ? `${formatPaise(amtP)} added` : "No change"; })()}</b></div>
          </section>
          <section className={ASIDE_CARD}>
            <h2 className="m-0 font-sans text-[17px] font-[650] tracking-normal">Who can add expenses</h2>
            <div className="flex flex-col gap-1.5 text-sm"><span><b>Owner</b> adds anything, no approval.</span><span><b>Manager</b> adds up to {formatPaise(todayList.data?.approvalLimitPaise ?? 500000)}, above that the Owner approves.</span><span><b>Accountant</b> adds and edits, for the books.</span><span><b>Mechanic</b> cannot see expenses.</span>{can("roles.manage") && <Link href="/app/settings/roles" className="font-semibold">Change these rules</Link>}</div>
          </section>
        </aside>
      </div>
    </Page>
  );
}
