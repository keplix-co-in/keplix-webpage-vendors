"use client";
import { useT } from "@/lib/i18n";
import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, type PayMode } from "@/lib/api";
import { useCan, useMe } from "@/hooks/useMe";
import { useLocked } from "@/hooks/useLocked";
import { fmtQty, todayIST } from "@/lib/dates";
import { formatPaise, rupeesToPaise } from "@/lib/money";
import { ErrorNote, Loading } from "@/components/ui";
import { FIELD_INPUT, FIELD_LABEL, FOOT_NOTE, NoAccess, Page, TitleBlock, btnClass } from "@/components/work";
import { CARD, Pill, SMALL_BTN, ViewOnlyPill, dShort } from "@/components/stock/kit";

interface Line { partId: string; qty: number; rate: string }
type Pay = "later" | "upi" | "cash";

/** Buy parts board (canvas page 8): type the supplier's bill so stock goes up; the second tab sends parts back. */
function BuyParts() {
  const tr = useT();
  const qc = useQueryClient(); const can = useCan(); const { data: me } = useMe(); const sp = useSearchParams();
  const locked = useLocked("stock");
  const allowed = can(["purchases.manage", "suppliers.view"]); const viewOnly = !can("purchases.manage") || locked;
  const canPay = can("suppliers.pay") && !locked; const canReturn = can("stock.edit") && !locked;
  const suppliers = useQuery({ queryKey: ["suppliers"], queryFn: api.suppliers, enabled: allowed });
  const parts = useQuery({ queryKey: ["parts", "all"], queryFn: () => api.parts({}), enabled: allowed && can("stock.view") });
  const recent = useQuery({ queryKey: ["purchases"], queryFn: () => api.purchases(), enabled: allowed });
  const [mode, setMode] = useState<"buy" | "return">("buy");
  const [supId, setSupId] = useState(sp.get("supplierId") ?? ""); const [newSup, setNewSup] = useState(false); const [sup, setSup] = useState({ name: "", phone: "" });
  const [billNo, setBillNo] = useState(""); const [date, setDate] = useState(todayIST()); const [why, setWhy] = useState("");
  const [lines, setLines] = useState<Line[]>([]); const [pay, setPay] = useState<Pay>("later"); const [msg, setMsg] = useState("");
  const [seeded, setSeeded] = useState(false);
  const partList = parts.data ?? [];
  if (!seeded && partList.length && sp.get("partId")) { setSeeded(true); const p = partList.find((x) => x.id === sp.get("partId")); if (p) setLines([{ partId: p.id, qty: 1, rate: p.buyPaise ? String(p.buyPaise / 100) : "" }]); }
  const isBuy = mode === "buy";
  const supList = (suppliers.data ?? []).filter((s) => s.active);
  const used = lines.map((l) => ({ ...l, part: partList.find((p) => p.id === l.partId) })).filter((l) => l.part);
  const lineBase = (l: Line) => Math.round(l.qty * (rupeesToPaise(l.rate) ?? 0));
  const sub = used.reduce((s, l) => s + lineBase(l), 0);
  const gst = used.reduce((s, l) => s + Math.round((lineBase(l) * (l.part!.gstRate ?? 0)) / 100), 0);
  const total = Math.round((sub + gst) / 100) * 100;
  const setLine = (id: string, f: (l: Line) => Line | null) => { setLines(lines.flatMap((l) => (l.partId === id ? (f(l) ? [f(l)!] : []) : [l]))); setMsg(""); };
  const reset = async () => { setLines([]); setBillNo(""); setWhy(""); setSup({ name: "", phone: "" }); setNewSup(false); for (const k of ["purchases", "parts", "part", "suppliers", "supplier"]) await qc.invalidateQueries({ queryKey: [k] }); };
  const save = useMutation({
    mutationFn: async () => {
      let supplierId = supId;
      if (newSup && sup.name.trim()) {
        supplierId = (await api.addSupplier({ name: sup.name.trim(), ...(sup.phone.trim() ? { phone: sup.phone.trim() } : {}) })).id;
        // remember it now: if the bill below fails, saving again must use this supplier, not add a second one
        setSupId(supplierId); setNewSup(false); setSup({ name: "", phone: "" });
        void qc.invalidateQueries({ queryKey: ["suppliers"] });
      }
      if (!supplierId) throw new Error(tr("Choose a supplier first."));
      if (!isBuy) return api.createReturn({ supplierId, noteNo: billNo, reason: why, lines: lines.map((l) => ({ partId: l.partId, qty: l.qty })) });
      return api.createPurchase({
        supplierId, billNo, billDate: date, lines: lines.map((l) => ({ partId: l.partId, qty: l.qty, ratePaise: rupeesToPaise(l.rate) ?? 0, gstRate: partList.find((p) => p.id === l.partId)?.gstRate ?? 0 })),
        ...(canPay && pay !== "later" ? { paidPaise: total, paidMode: pay as PayMode } : {}),
      });
    },
    onSuccess: async () => {
      const n = lines.reduce((s, l) => s + l.qty, 0);
      setMsg(isBuy ? `${tr("Saved. {a} parts added to stock.", { a: fmtQty(n) })} ${pay === "later" || !canPay ? tr("{a} added to what you owe.", { a: formatPaise(total) }) : tr("Paid.")}` : tr("Saved. {a} parts taken off the shelf. Ask the supplier for a credit note.", { a: fmtQty(n) }));
      await reset();
    },
  });
  if (!allowed) return <Page><NoAccess need={tr("Buy parts")} person={me?.user.name} role={me?.role.name} /></Page>;
  const addable = partList.filter((p) => !lines.some((l) => l.partId === p.id));
  const ready = !viewOnly && lines.length > 0 && (!!supId || (newSup && !!sup.name.trim())) && !!billNo.trim() && (isBuy ? used.every((l) => (rupeesToPaise(l.rate) ?? 0) > 0) : why.trim().length >= 3) && !save.isPending;
  const cols = isBuy ? "minmax(0,2.2fr) 130px 100px 70px 110px 44px" : "minmax(0,2.2fr) 130px 44px";
  const head = "px-1 py-2 text-xs font-[650] uppercase tracking-[.06em] text-ink-2";
  return (
    <Page>
      <TitleBlock title={tr("Parts came in")} subtitle={tr("Type the bill from your supplier. Saving puts the parts on your shelf.")}>
        {viewOnly && <ViewOnlyPill />}
        <Link href="/app/parts" className={btnClass("secondary")}>{tr("Back to Stock")}</Link>
      </TitleBlock>
      <div className="flex flex-wrap items-start gap-5">
        <section aria-labelledby="bp-h" className={`${CARD} flex-[999_1_640px]`}>
          <div className="inline-flex gap-1 self-start rounded-full bg-[#f2efe8] p-1">
            <Pill on={isBuy} onClick={() => { setMode("buy"); setMsg(""); }}>{tr("Buy parts")}</Pill>
            {canReturn && <Pill on={!isBuy} onClick={() => { setMode("return"); setMsg(""); }}>{tr("Return to supplier")}</Pill>}
          </div>
          <h2 id="bp-h" className="m-0 font-sans text-[17px] font-[650]">{isBuy ? tr("Supplier bill") : tr("Return to supplier")}</h2>
          <div className="flex flex-col gap-2"><span className={FIELD_LABEL}>{tr("Supplier")}</span>
            <div className="flex flex-wrap gap-2">
              {supList.map((s) => <Pill key={s.id} on={!newSup && s.id === supId} disabled={viewOnly} onClick={() => { setSupId(s.id); setNewSup(false); setMsg(""); }}>{s.name}</Pill>)}
              {!viewOnly && <Pill dashed onClick={() => setNewSup(!newSup)}>{tr("+ New supplier")}</Pill>}
            </div>
            {newSup && <div className="flex flex-wrap gap-2.5"><input type="text" aria-label={tr("New supplier name")} placeholder={tr("Shop name")} value={sup.name} onChange={(e) => setSup({ ...sup, name: e.target.value })} className={`${FIELD_INPUT} min-w-[200px] flex-[1_1_200px] !w-auto`} /><input type="tel" aria-label={tr("New supplier phone")} placeholder={tr("Phone number")} value={sup.phone} onChange={(e) => setSup({ ...sup, phone: e.target.value })} className={`${FIELD_INPUT} min-w-[160px] flex-[1_1_160px] !w-auto`} /></div>}
          </div>
          <div className="grid gap-3.5 grid-cols-[repeat(auto-fit,minmax(200px,1fr))]">
            <div className="flex flex-col gap-1.5"><label htmlFor="pe-bill" className={FIELD_LABEL}>{isBuy ? tr("Supplier bill number") : tr("Return note number")}</label><input id="pe-bill" type="text" value={billNo} onChange={(e) => setBillNo(e.target.value)} disabled={viewOnly} className={`${FIELD_INPUT} font-mono`} /></div>
            {isBuy && <div className="flex flex-col gap-1.5"><label htmlFor="pe-date" className={FIELD_LABEL}>{tr("Date")}</label><input id="pe-date" type="date" max={todayIST()} value={date} onChange={(e) => setDate(e.target.value)} disabled={viewOnly} className={FIELD_INPUT} /></div>}
          </div>
          <div className="overflow-x-auto"><div role="table" aria-label={tr("Parts on the bill")} className="flex flex-col" style={{ minWidth: isBuy ? 640 : 380 }}>
            <div role="row" className="grid gap-2.5" style={{ gridTemplateColumns: cols }}>
              <span role="columnheader" className={head}>{tr("Part")}</span><span role="columnheader" className={`${head} text-center`}>{tr("Qty")}</span>
              {isBuy && <><span role="columnheader" className={`${head} text-right`}>{tr("Price")}</span><span role="columnheader" className={`${head} text-right`}>{tr("GST")}</span><span role="columnheader" className={`${head} text-right`}>{tr("Amount")}</span></>}
              <span role="columnheader" className={head}><span className="sr-only">{tr("Remove")}</span></span>
            </div>
            {used.map((l) => (
              <div role="row" key={l.partId} className="grid items-center gap-2.5 border-t border-[#f0ece4] px-1 py-2.5 text-[15px]" style={{ gridTemplateColumns: cols }}>
                <span role="cell" className="flex flex-col"><span className="font-semibold">{l.part!.name}</span><span className="font-mono text-xs text-muted">{l.part!.partNo ?? ""}</span></span>
                <span role="cell" className="flex items-center justify-center gap-1.5">
                  <button type="button" aria-label={tr("One less")} disabled={viewOnly} onClick={() => setLine(l.partId, (x) => ({ ...x, qty: Math.max(1, x.qty - 1) }))} className={`${SMALL_BTN} !h-10 !min-h-10 !w-10 !text-lg`}>−</button>
                  <span className="min-w-6 text-center font-[650] tabular-nums">{fmtQty(l.qty)}</span>
                  <button type="button" aria-label={tr("One more")} disabled={viewOnly} onClick={() => setLine(l.partId, (x) => ({ ...x, qty: x.qty + 1 }))} className={`${SMALL_BTN} !h-10 !min-h-10 !w-10 !text-lg`}>+</button>
                </span>
                {isBuy && <>
                  <span role="cell" className="text-right"><input aria-label={tr("Price of {a}", { a: l.part!.name })} inputMode="decimal" value={l.rate} onChange={(e) => setLine(l.partId, (x) => ({ ...x, rate: e.target.value }))} disabled={viewOnly} className={`${FIELD_INPUT} !h-10 text-right tabular-nums`} /></span>
                  <span role="cell" className="text-right text-ink-2">{l.part!.gstRate}%</span>
                  <span role="cell" className="text-right font-[650] tabular-nums">{formatPaise(lineBase(l))}</span>
                </>}
                <span role="cell"><button type="button" aria-label={tr("Remove this line")} disabled={viewOnly} onClick={() => setLine(l.partId, () => null)} className={`${SMALL_BTN} !h-10 !min-h-10 !w-10 !text-lg`}>×</button></span>
              </div>))}
          </div></div>
          {!viewOnly && <div className="flex flex-col gap-2"><span className={FIELD_LABEL}>{tr("Add a part to the bill")}</span>
            <div className="flex flex-wrap gap-2">{addable.slice(0, 12).map((p) => <button key={p.id} type="button" onClick={() => { setLines([...lines, { partId: p.id, qty: 1, rate: p.buyPaise ? String(p.buyPaise / 100) : "" }]); setMsg(""); }} className="min-h-10 cursor-pointer rounded-full border border-line-strong bg-white px-4 text-sm font-[650] text-ink">+ {p.name}</button>)}</div></div>}
          {isBuy && <div className="flex flex-col items-end gap-1.5 border-t border-line pt-3 tabular-nums"><span className="text-sm text-ink-2">{tr("Before GST {a}", { a: formatPaise(sub) })}</span><span className="text-sm text-ink-2">{tr("GST {a}", { a: formatPaise(gst) })}</span><span className="font-heading text-[28px] font-bold">{tr("Total {a}", { a: formatPaise(total) })}</span></div>}
          {isBuy && canPay && <div className="flex flex-col gap-2"><span className={FIELD_LABEL}>{tr("Payment")}</span>
            <div className="flex flex-wrap gap-2">{([["later", tr("Pay later")], ["upi", tr("Paid now, UPI")], ["cash", tr("Paid now, cash")]] as [Pay, string][]).map(([k, l]) => <Pill key={k} on={pay === k} onClick={() => setPay(k)}>{l}</Pill>)}</div>
            <span className="text-[13px] text-muted">{pay === "later" ? tr("The total is added to what you owe {a}. Pay it under Suppliers, below.", { a: supList.find((s) => s.id === supId)?.name ?? tr("the supplier") }) : tr("Marked as paid. The payment is written in your daily hisab.")}</span></div>}
          {!isBuy && <div className="flex flex-col gap-1.5"><label htmlFor="pe-why" className={FIELD_LABEL}>{tr("Why are you sending these back?")}</label><input id="pe-why" type="text" value={why} onChange={(e) => setWhy(e.target.value)} placeholder={tr("Wrong part supplied")} className={FIELD_INPUT} /><span className="text-[13px] text-muted">{tr("Stock goes down. Ask the supplier for a credit note; what you owe them is not changed here yet.")}</span></div>}
          <div className="flex flex-wrap items-center gap-2.5">
            <button type="button" disabled={!ready} onClick={() => { setMsg(""); save.mutate(); }} className={btnClass("primary")}>{isBuy ? tr("Save bill and add stock") : tr("Save return and take stock out")}</button>
            {msg && <span role="status" className="text-sm font-semibold text-[#135c32]">{msg}</span>}
          </div>
          <ErrorNote error={save.error} />
        </section>
        <aside aria-labelledby="bp-r" className={`${CARD} flex-[1_1_300px]`}>
          <h2 id="bp-r" className="m-0 font-sans text-[17px] font-[650]">{tr("Recent purchases")}</h2>
          {recent.isLoading && <Loading />}
          {(recent.data ?? []).slice(0, 5).map((r) => (
            <div key={r.id} className="flex justify-between gap-2.5 border-t border-[#f0ece4] py-2.5">
              <span className="flex flex-col gap-0.5"><span className="text-[15px] font-semibold">{r.supplier?.name}</span><span className="text-[13px] text-muted"><span className="font-mono">{r.billNo}</span> · {dShort(r.billDate)}</span></span>
              <span className="flex flex-col items-end gap-0.5">{r.totalPaise != null && <span className="font-[650] tabular-nums">{formatPaise(r.totalPaise)}</span>}
                {r.totalPaise != null && <span className="rounded-full px-2 py-px text-xs font-[650]" style={r.status === "paid" ? { background: "#d8f3e1", color: "#135c32" } : { background: "#fdf0c8", color: "#7a4b05" }}>{r.status === "paid" ? tr("Paid") : "Due"}</span>}</span>
            </div>))}
          <span className="text-sm text-muted">{tr("Every bill and payment is under Suppliers, lower on this page.")}</span>
        </aside>
      </div>
      <p className={FOOT_NOTE}>{tr("Owner, Manager and Accountant can open this page. Accountant can only look. Pay later adds the total to what you owe the supplier. New parts are added from the Stock page.")}</p>
    </Page>
  );
}
export default function BuyPartsPage() { return <Suspense fallback={<Loading />}><BuyParts /></Suspense>; }
