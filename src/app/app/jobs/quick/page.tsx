"use client";
import { useT } from "@/lib/i18n";
import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useMutation, useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { ErrorNote } from "@/components/ui";
import { useCan, useMe } from "@/hooks/useMe";
import { formatPlate, normalizePlate } from "@/lib/plate";
import { ALink, Btn, FIELD_INPUT, FIELD_LABEL, FormSection, HINT, LField, NoAccess, Page, TABLE_HEAD, TABLE_ROW, TableShell, TitleBlock, FIELD_GRID, ASIDE_CARD, FORM_ASIDE, FORM_COLS, FORM_MAIN } from "@/components/work";
import { Ico, ICON } from "@/components/steps";
import { StockPicker } from "@/components/StockPicker";
import { useLocked } from "@/hooks/useLocked";
import { JobTypeTabs } from "@/components/jobflow/JobTypeTabs";
import { Lookup, type LookupState } from "@/components/jobflow/Lookup";
import { MoneySplit, toSplit, type SplitText } from "@/components/jobflow/MoneySplit";
import { balancePaise, canClose, rupees, udhaarProblem } from "@/lib/jobflow";
import { rupeesToPaise } from "@/lib/money";
import { todayIST } from "@/lib/dates";
import { steps } from "@/lib/steps";
import { UtrField, useUtrUsed, validUtr } from "@/components/jobflow/UtrField";
import { PhoneError, PhoneOwner, phoneOwnerOf } from "@/components/jobflow/PhoneFields";
import { validMobile } from "@/lib/phone";
import { canTakeJobs } from "@/lib/staff";

interface QLine { kind: "labour" | "part"; name: string; qty: number; unitPaise: number; gstRate?: number; partId?: string }
const ZERO: SplitText = { cash: "", upi: "", card: "", udhaar: "" };
const initials = (n: string) => n.split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase();

/** Canvas QuickJob: one screen for small work. Find the car, add the work, take the payment, then bill and close in one go. */
function QuickJob() {
  const tr = useT();
  const router = useRouter(); const sp = useSearchParams(); const can = useCan(); const me = useMe().data;
  const [lk, setLk] = useState<LookupState>({ q: "", customer: null, vehicle: null, isNew: false, addCar: false });
  const [name, setName] = useState(""); const [phone, setPhone] = useState(""); const [makeModel, setMakeModel] = useState("");
  const [lines, setLines] = useState<QLine[]>([]); const [item, setItem] = useState(""); const [kind, setKind] = useState<"labour" | "part">("labour"); const [qty, setQty] = useState("1"); const [price, setPrice] = useState("");
  const noStock = useLocked("stock"); const [gst, setGst] = useState("18"); const [part, setPart] = useState<{ id: string; name: string } | null>(null);
  const regular = me?.garage.gstType === "regular";
  const [mech, setMech] = useState(""); const [text, setText] = useState<SplitText>(ZERO); const [due, setDue] = useState("");
  const allowed = can(["bills.create"]) && can("jobs.create");
  const staffQ = useQuery({ queryKey: ["staff"], queryFn: api.staff, enabled: allowed && can("jobs.assign") && can("staff.view") });
  const split = toSplit(text);
  const total = lines.reduce((s, l) => s + Math.round(l.qty * l.unitPaise), 0);
  const sum = (k: string) => lines.filter((l) => l.kind === k).reduce((s, l) => s + Math.round(l.qty * l.unitPaise), 0);
  const problem = udhaarProblem(split, due, todayIST());
  const plate = normalizePlate(lk.q);
  const [utr, setUtr] = useState("");
  const [lineErr, setLineErr] = useState("");
  const utrUsed = useUtrUsed(utr);
  const utrBad = split.upi > 0 && (!validUtr(utr) || utrUsed);
  const custOk = !!lk.customer || (lk.isNew && name.trim() !== "" && validMobile(phone));
  const carOk = !!lk.vehicle || ((lk.isNew || lk.addCar) && plate.length >= 6);
  const ready = allowed && custOk && carOk && lines.length > 0 && canClose(total, split) && !problem && !utrBad;
  const run = useMutation({
    mutationFn: (useCustomerId?: string) => {
      const [make, ...rest] = makeModel.trim().split(/\s+/);
      const payments = (["cash", "upi", "card"] as const).filter((m) => split[m] > 0).map((m) => ({ method: m, amountPaise: split[m], ...(m === "upi" ? { utr } : {}) }));
      if (split.udhaar > 0) payments.push({ method: "udhaar", amountPaise: split.udhaar, dueDate: due } as never);
      return steps.quick({
        complaint: lines.map((l) => l.name).join(", "), ...(mech ? { mechanicId: mech } : {}),
        ...(lk.customer || useCustomerId ? { customerId: lk.customer?.id ?? useCustomerId } : { customer: { name, phone, type: "person" } }),
        ...(lk.vehicle ? { vehicleId: lk.vehicle.id } : { vehicle: { plate, ...(make ? { make } : {}), ...(rest.length ? { model: rest.join(" ") } : {}) } }),
        lines: lines.map((l) => ({ kind: l.kind, name: l.name, qty: l.qty, unitPaise: l.unitPaise, ...(regular ? { gstRate: l.gstRate ?? 18 } : {}), ...(l.partId ? { partId: l.partId } : {}) })), payments,
      });
    },
    onSuccess: (r) => router.push(r?.bill?.id ? `/app/bills/${r.bill.id}` : "/app/jobs"),
  });
  if (!allowed) return <Page><NoAccess need={tr("Create bills")} role={me?.role.name} person={me?.user.name} phone={tr("Quick jobs are for the owner and manager. Mechanics tell the counter when work is done.")} /></Page>;
  const addLine = () => {
    const p = rupeesToPaise(price); const n = Number(qty);
    const bad = !item.trim() ? tr("Enter the item name.") : !(n > 0) ? tr("Quantity must be more than 0.") : p === null ? tr("Enter a price of 0 or more.") : "";
    setLineErr(bad); if (bad || p === null) return;
    setLines([...lines, { kind, name: item.trim(), qty: n, unitPaise: p, gstRate: Number(gst), ...(kind === "part" && part?.name === item.trim() ? { partId: part.id } : {}) }]); setItem(""); setPrice(""); setQty("1"); setPart(null);
  };
  const grid = "grid-cols-[minmax(0,2.4fr)_minmax(0,.9fr)_50px_minmax(0,1.1fr)_32px]";

  return (
    <Page>
      <TitleBlock title={tr("Quick job")} subtitle={tr("For small work like a puncture or a bulb. Find the car, add the work, take the payment and close. No estimate approval and no handover step.")}>
        <ALink href="/app/jobs/new">{tr("Full job instead")}</ALink>
      </TitleBlock>
      <JobTypeTabs quick />
      <div className={FORM_COLS}>
        <div className={FORM_MAIN}>
          <FormSection title={tr("1. Find the car and customer")} hint={tr("A new customer is added on this screen too.")}>
            <Lookup onChange={setLk} initial={sp.get("q") ?? ""} />
            {(lk.isNew || lk.addCar) && (
              <div className={FIELD_GRID}>
                {lk.isNew && <>
                  <LField id="qname" label={tr("Customer name")}><input id="qname" value={name} onChange={(e) => setName(e.target.value)} className={FIELD_INPUT} /></LField>
                  <LField id="qphone" label={tr("Phone (WhatsApp)")}><input id="qphone" type="tel" inputMode="numeric" value={phone} onChange={(e) => { setPhone(e.target.value); if (phoneOwnerOf(run.error)) run.reset(); }} className={FIELD_INPUT} /><PhoneError value={phone} /></LField>
                </>}
                <LField id="qmake" label={tr("Make and model")} hint={plate ? tr("Plate {a}", { a: formatPlate(plate) }) : undefined}><input id="qmake" value={makeModel} onChange={(e) => setMakeModel(e.target.value)} placeholder={tr("e.g. Maruti Baleno")} className={FIELD_INPUT} /></LField>
              </div>
            )}
          </FormSection>
          <FormSection title={tr("2. Work done and prices")} hint={tr("No customer approval step. Agree the price at the counter.")}>
            <TableShell label={tr("Quick job lines")} minW={480}>
              <div role="row" className={`${TABLE_HEAD} ${grid}`}><span role="columnheader">{tr("Item")}</span><span role="columnheader">{tr("Type")}</span><span role="columnheader">{tr("Qty")}</span><span role="columnheader" className="text-right">{tr("Price")}</span><span /></div>
              {lines.map((l, i) => <div role="row" key={i} className={`${TABLE_ROW} ${grid} text-[15px]`}><span role="cell" className="font-semibold">{l.name}</span><span role="cell" className="capitalize">{l.kind}</span><span role="cell" className="tabular-nums">{l.qty}</span><span role="cell" className="text-right font-semibold tabular-nums">{rupees(Math.round(l.qty * l.unitPaise))}</span><button type="button" aria-label={tr("Remove {a}", { a: l.name })} className="text-bad" onClick={() => setLines(lines.filter((_, k) => k !== i))}>×</button></div>)}
              {lines.length === 0 && <div className="px-4 py-6 text-center text-sm text-ink-2">{tr("No lines yet.")}</div>}
            </TableShell>
            <div className="grid grid-cols-2 gap-2 md:grid-cols-[minmax(0,2fr)_1fr_80px_1fr_auto] md:items-end">
              <label className="col-span-2 flex flex-col gap-1.5 md:col-span-1"><span className={FIELD_LABEL}>{tr("Item")}</span><input aria-label={tr("Item")} className={FIELD_INPUT} value={item} onChange={(e) => setItem(e.target.value)} placeholder={tr("e.g. Puncture repair")} /></label>
              <label className="flex flex-col gap-1.5"><span className={FIELD_LABEL}>{tr("Type")}</span><select aria-label={tr("Type")} className={FIELD_INPUT} value={kind} onChange={(e) => setKind(e.target.value as "labour" | "part")}><option value="labour">{tr("Labour")}</option><option value="part">{tr("Part")}</option></select></label>
              <label className="flex flex-col gap-1.5"><span className={FIELD_LABEL}>{tr("Qty")}</span><input aria-label={tr("Qty")} className={FIELD_INPUT} value={qty} onChange={(e) => setQty(e.target.value)} /></label>
              <label className="flex flex-col gap-1.5"><span className={FIELD_LABEL}>{tr("Price (₹)")}</span><input aria-label={tr("Price")} inputMode="decimal" className={FIELD_INPUT} value={price} onChange={(e) => setPrice(e.target.value)} /></label>
              <Btn type="button" kind="secondary" onClick={addLine}><Ico d={ICON.plus} />{tr("Add a line")}</Btn>
            </div>
            {regular && <label className="flex w-32 flex-col gap-1.5"><span className={FIELD_LABEL}>{tr("GST in price")}</span><select aria-label="GST" className={FIELD_INPUT} value={gst} onChange={(e) => setGst(e.target.value)}>{[...new Set(["0", "5", "18", "40", gst])].map((r) => <option key={r} value={r}>{r}%</option>)}</select></label>}
            {kind === "part" && can("stock.view") && <div className="grid grid-cols-2 md:grid-cols-6"><StockPicker onPick={(s) => {
              const rate = s.gstRate ?? 18;
              setPart({ id: s.id, name: s.name.trim() }); setItem(s.name.trim()); setGst(String(rate));
              // the stock price is before GST; the price typed here includes it
              setPrice(String(Math.round((s.sellPaise ?? 0) * (regular ? (100 + rate) / 100 : 1)) / 100));
            }} /></div>}
            {lineErr && <span role="alert" className="text-[13px] text-bad">{lineErr}</span>}
            <span className={HINT}>{noStock ? tr("Type an item and a price.") : tr("Type an item and a price, or pick a part from stock so its count goes down.")}</span>
            {staffQ.data && (
              <div className="flex flex-col gap-1.5"><span id="qm-l" className={FIELD_LABEL}>{tr("Mechanic (optional)")}</span>
                <div role="group" aria-labelledby="qm-l" className="flex flex-wrap gap-2">{staffQ.data.filter(canTakeJobs).map((s) => { const on = mech === s.id; return <button key={s.id} type="button" aria-pressed={on} onClick={() => setMech(on ? "" : s.id)} className={`flex min-h-11 cursor-pointer items-center gap-2.5 rounded-xl border-[1.5px] px-3 text-sm font-[650] text-ink ${on ? "border-accent bg-[#fff0e6]" : "border-line-strong bg-white"}`}><span aria-hidden className="grid size-7 place-items-center rounded-full bg-[#17140f] text-[11px] font-bold text-[#faf8f4]">{initials(s.name)}</span>{s.name}</button>; })}</div></div>
            )}
          </FormSection>
          <FormSection title={tr("3. Payment")} hint={tr("Leave a box at 0 if it was not used")}>
            <MoneySplit text={text} onChange={setText} total={total} dueDate={due} onDue={setDue} customer={lk.customer?.name ?? name} upiId={me?.garage.upiId} modes={me?.garage.payModes} problem={problem} />
            {split.upi > 0 && <UtrField value={utr} onChange={setUtr} used={utrUsed} />}
          </FormSection>
        </div>
        <aside className={FORM_ASIDE} aria-label={tr("Bill summary")}>
          <section className={ASIDE_CARD}>
            <span className="text-[17px] font-[650]">{tr("Bill summary")}</span>
            {[[tr("Labour"), sum("labour")], [tr("Parts"), sum("part")]].map(([k, v]) => <div key={k as string} className="flex justify-between gap-3 text-[15px]"><span>{k}</span><span className="tabular-nums">{rupees(v as number)}</span></div>)}
            <div className="flex justify-between gap-3 border-t border-line pt-2.5 text-[15px] font-bold"><span>{tr("Total to pay")}</span><span className="tabular-nums">{rupees(total)}</span></div>
            <span className="text-[13px] text-muted">{regular ? tr("Prices include GST. ") : ""}{tr("The bill number is given when you generate it. After that, lines and amounts are locked.")}</span>
            {phoneOwnerOf(run.error) ? <PhoneOwner owner={phoneOwnerOf(run.error)!} busy={run.isPending} onUse={() => run.mutate(phoneOwnerOf(run.error)!.customerId)} onChange={() => { run.reset(); setPhone(""); document.getElementById("qphone")?.focus(); }} /> : <ErrorNote error={run.error} />}
            <Btn disabled={!ready || run.isPending} onClick={() => run.mutate(undefined)}><Ico d={ICON.check} />{run.isPending ? tr("Working…") : tr("Generate bill & close")}</Btn>
            <span className="text-sm font-semibold">{tr("Paid {a} · Pay later {b} · balance {c}", { a: rupees(split.cash + split.upi + split.card), b: rupees(split.udhaar), c: rupees(balancePaise(total, split)) })}{total > 0 && balancePaise(total, split) === 0 ? tr(" · matches the bill") : ""}</span>
            <span className="text-[13px] text-muted">{tr("A job can’t close until its bill is paid or marked pay later. If the balance is not ₹0, this button stays locked: “Close is locked until the bill is paid or marked pay later”.")}</span>
          </section>
          <section className={ASIDE_CARD}><span className="text-[17px] font-[650]">{tr("Who can do this")}</span><span className="text-[13px] text-muted">{tr("Owner and Manager can run a quick job. Mechanic and Accountant cannot generate bills.")}</span></section>
        </aside>
      </div>
    </Page>
  );
}

export default function QuickJobPage() { return <Suspense fallback={null}><QuickJob /></Suspense>; }
