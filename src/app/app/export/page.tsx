"use client";
import { useT, tk } from "@/lib/i18n";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, type GstReport } from "@/lib/api";
import { useCan, useMe } from "@/hooks/useMe";
import { ErrorNote, Loading } from "@/components/ui";
import { ASIDE_CARD, FIELD_INPUT, FIELD_LABEL, FOOT_NOTE, HINT, NoAccess, Page, TABLE_HEAD, TABLE_ROW, TableShell, TILE_GRID, Tile, TitleBlock, btnClass } from "@/components/work";
import { FORMATS, creditRows, inRupees, salesRows, toCsv, toExcelXml, toJson, toPrintHtml, toTallyXml, type Dataset, type ExportBill, type ExportNote, type FormatKey, type Row, type TallyNames } from "@/lib/exportFiles";
import { formatPaise } from "@/lib/money";
import { monthIST, shiftMonth } from "@/lib/dates";

const ITEMS = [
  { key: "sales", name: tk("Sales register"), note: tk("Every bill with GST split, B2B and B2C marked.") },
  { key: "receipts", name: tk("Receipts"), note: tk("Every payment received, with UTR for UPI.") },
  { key: "credit", name: tk("Credit notes"), note: tk("Cancelled and corrected bills.") },
  { key: "udhaar", name: tk("Customer dues"), note: tk("Who owes what, bill by bill.") },
  { key: "cash", name: tk("Cash book / day book"), note: tk("Cash and bank, day by day.") },
  { key: "gst", name: tk("GST (GSTR-1)"), note: tk("B2B, B2C and credit note tables.") },
  { key: "hsn", name: tk("HSN / SAC summary"), note: tk("Sales by code and tax rate.") },
] as const;
type ItemKey = (typeof ITEMS)[number]["key"];
const LEDGERS: [keyof TallyNames, string][] = [["sales", tk("Sales ledger")], ["cgst", tk("CGST")], ["sgst", tk("SGST")], ["igst", tk("IGST")], ["cash", tk("Cash")], ["bank", tk("Bank / UPI")], ["roundoff", tk("Round off")], ["debtors", tk("Sundry debtors group")]];
const mLong = (m: string) => new Date(`${m}-01T00:00:00+05:30`).toLocaleDateString("en-IN", { month: "long", year: "numeric" });
const save = (name: string, type: string, text: string) => { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click(); URL.revokeObjectURL(a.href); };
const istDay = (iso: string) => (iso ? new Date(new Date(iso).getTime() + 5.5 * 3600_000).toISOString().slice(0, 10) : "");
const lastDay = (m: string) => `${m}-${String(new Date(Number(m.slice(0, 4)), Number(m.slice(5)), 0).getDate()).padStart(2, "0")}`;

/** Finance board "Export for CA / Tally": period, items, format, Tally ledger names, share with the CA, last exports. Owner and accountant. */
export default function ExportForCa() {
  const tr = useT();
  const can = useCan(); const { data: me } = useMe(); const qc = useQueryClient();
  const allowed = can("reports.view"); const owner = can("roles.manage");
  const cur = monthIST();
  const [tab, setTab] = useState<"Export" | "GST summary">("Export"); const [per, setPer] = useState<"Month" | "Quarter">("Month"); const [month, setMonth] = useState(shiftMonth(cur, -1));
  const [sel, setSel] = useState<Record<ItemKey, boolean>>({ sales: true, receipts: true, credit: true, udhaar: true, cash: false, gst: true, hsn: true });
  const [fmt, setFmt] = useState<FormatKey>("Tally XML"); const [email, setEmail] = useState(""); const [draft, setDraft] = useState<Record<string, string> | null>(null); const [busy, setBusy] = useState(false); const [err, setErr] = useState<unknown>(null); const [problems, setProblems] = useState<string[]>([]);
  const months = per === "Month" ? [month] : [shiftMonth(month, -2), shiftMonth(month, -1), month];
  const from = `${months[0]}-01`; const to = lastDay(months[months.length - 1]!);
  const label = per === "Month" ? mLong(month) : `${mLong(months[0]!)} – ${mLong(month)}`;
  const gstQ = useQuery({ queryKey: ["gst", ...months], queryFn: () => Promise.all(months.map((m) => api.gstReport(m, months[0]))), enabled: allowed });
  const hist = useQuery({ queryKey: ["export", "history"], queryFn: () => api.exportHistory(), enabled: allowed });
  const ledgersQ = useQuery({ queryKey: ["tally-ledgers"], queryFn: () => api.tallyLedgers(), enabled: allowed });
  const log = useMutation({ mutationFn: (v: { formats: string[]; kind?: "download" | "share"; email?: string }) => api.logExport({ month, formats: v.formats, by: me?.user.name ?? "", kind: v.kind, email: v.email }), onSuccess: () => void qc.invalidateQueries({ queryKey: ["export", "history"] }) });
  const saveNames = useMutation({ mutationFn: (l: Record<string, string>) => api.saveTallyLedgers(l), onSuccess: () => { setDraft(null); void qc.invalidateQueries({ queryKey: ["tally-ledgers"] }); } });
  if (!allowed) return <Page><NoAccess need={tr("Export for CA / Tally")} role={me?.role.name} person={me?.user.name} /></Page>;
  const ds = gstQ.data ?? [];
  const sum = (f: (r: GstReport) => number) => ds.reduce((s, r) => s + f(r), 0);
  const left = ds.at(-1)?.creditLeftPaise ?? 0; const blocked = sum((r) => r.blockedCreditPaise ?? 0); const rent = sum((r) => r.rentNoGstinPaise ?? 0);
  const names = { ...(ledgersQ.data ?? {}), ...(draft ?? {}) } as TallyNames;
  const chosen = ITEMS.filter((i) => sel[i.key]);

  /** Pulls only what was ticked, so an accountant's file holds exactly what the page says. */
  async function build(): Promise<{ sets: Dataset[]; raw: { sales: ExportBill[]; receipts: Row[]; credit: ExportNote[] } }> {
    const need = (k: ItemKey) => sel[k] || fmt === "Tally XML" && (k === "sales" || k === "receipts" || k === "credit");
    const [exp, pays, ud, book] = await Promise.all([
      need("sales") || need("credit") ? api.billsExport({ from, to }) : { bills: [], creditNotes: [] }, need("receipts") ? api.payments({ status: "confirmed", from, to }) : [],
      sel.udhaar ? api.udhaarPage() : null, sel.cash ? Promise.all(months.map((m) => api.cashBook(m))) : [],
    ]);
    const sales = exp.bills; const credit = exp.creditNotes;
    const receipts = pays.map((p) => ({ date: istDay(p.createdAt ?? ""), billNumber: p.bill?.invoiceNo ?? p.bill?.number ?? "", customer: p.bill?.customer?.name ?? "", method: p.method, utr: p.utr ?? "", amountPaise: p.amountPaise }) as Row);
    const sets: Dataset[] = [];
    if (sel.sales) sets.push({ name: "Sales register", rows: salesRows(sales) });
    if (sel.receipts) sets.push({ name: "Receipts", rows: receipts });
    if (sel.credit) sets.push({ name: "Credit notes", rows: creditRows(credit) });
    if (sel.udhaar && ud) sets.push({ name: "Customer dues", rows: ud.customers.flatMap((c) => c.bills.map((b) => ({ customer: c.customer.name, billNumber: b.number, balancePaise: b.balancePaise, ageDays: c.ageDays }) as Row)) });
    if (sel.cash) sets.push({ name: "Cash book", rows: (book as { days?: { date: string; openingPaise: number; cashInPaise: number; cashOutPaise: number; depositPaise: number; closingPaise: number }[] }[]).flatMap((b) => (b.days ?? []).map((d) => ({ date: d.date, openingPaise: d.openingPaise, cashInPaise: d.cashInPaise, cashOutPaise: d.cashOutPaise, depositPaise: d.depositPaise, closingPaise: d.closingPaise }) as Row)) });
    if (sel.gst) sets.push({ name: "GSTR-1", rows: ds.flatMap((r) => r.gstr1.map((g) => ({ month: r.month, type: g.type, invoices: g.invoices, taxablePaise: g.taxablePaise, cgstPaise: g.cgstPaise, sgstPaise: g.sgstPaise, igstPaise: g.igstPaise ?? 0, taxPaise: g.taxPaise }) as Row)) });
    if (sel.hsn) sets.push({ name: "HSN-SAC summary", rows: ds.flatMap((r) => r.hsn.map((h) => ({ month: r.month, code: h.code, what: h.what, rate: h.rate, taxablePaise: h.taxablePaise, cgstPaise: h.cgstPaise, sgstPaise: h.sgstPaise, igstPaise: h.igstPaise ?? 0, taxPaise: h.taxPaise }) as Row)) });
    return { sets, raw: { sales, receipts, credit } };
  }
  async function download() {
    setBusy(true); setErr(null); setProblems([]);
    try {
      if (fmt === "GSTR-1 JSON") {
        // the portal takes one file per month
        const found: string[] = [];
        for (const m of months) { const g = await api.gstr1(m); found.push(...g.problems); save(`gstr1-${m}.json`, "application/json", JSON.stringify(g.file)); }
        setProblems(found); log.mutate({ formats: [fmt] }); return;
      }
      const { sets, raw } = await build(); const base = `keplix-${months[0]}${months.length > 1 ? `-${month}` : ""}`;
      if (fmt === "CSV") save(`${base}.csv`, "text/csv", toCsv(inRupees(sets)));
      else if (fmt === "JSON") save(`${base}.json`, "application/json", toJson(sets, { garage: me?.garage.name, period: label }));
      else if (fmt === "Excel") save(`${base}.xls`, "application/vnd.ms-excel", toExcelXml(inRupees(sets)));
      else if (fmt === "Tally XML") save(`${base}-tally.xml`, "application/xml", toTallyXml(raw, names));
      else { const w = window.open("", "_blank"); if (w) { w.document.write(toPrintHtml(`${me?.garage.name ?? "KEPLIX"} · ${label}`, inRupees(sets))); w.document.close(); w.focus(); w.print(); } }
      log.mutate({ formats: [fmt] });
    } catch (e) { setErr(e); } finally { setBusy(false); }
  }
  const pill = (on: boolean) => `min-h-10 cursor-pointer rounded-full border-0 px-[18px] text-sm font-[650] ${on ? "bg-ink text-paper" : "bg-transparent text-ink"}`;
  return (
    <Page>
      <TitleBlock title={tr("Export for CA / Tally")} subtitle={tr("Pick the month and the file your CA needs. Download it or email it.")} />
      <div role="group" aria-label={tr("Page tabs")} className="flex gap-0.5 self-start rounded-full border border-line bg-[#f2efe8] p-[3px]">{(["Export", "GST summary"] as const).map((t) => <button key={t} type="button" aria-pressed={tab === t} onClick={() => setTab(t)} className={pill(tab === t)}>{tr(t)}</button>)}</div>
      {(gstQ.isLoading || ledgersQ.isLoading) && <Loading />}<ErrorNote error={err ?? gstQ.error ?? log.error ?? saveNames.error} />
      {tab === "GST summary" && <>
        <div className={TILE_GRID}>
          <Tile label={tr("Taxable sales")} value={formatPaise(sum((r) => r.taxableSalesPaise))} note={tr("After credit notes · {a} invoices", { a: sum((r) => r.invoiceCount) })} />
          <Tile label={tr("GST collected")} value={formatPaise(sum((r) => r.gstCollectedPaise))} note={`CGST ${formatPaise(sum((r) => r.cgstPaise))} + SGST ${formatPaise(sum((r) => r.sgstPaise))}${sum((r) => r.igstPaise ?? 0) ? ` + IGST ${formatPaise(sum((r) => r.igstPaise ?? 0))}` : ""}`} />
          <Tile label={tr("Input credit")} value={formatPaise(sum((r) => r.inputCreditPaise))} note={tr("From purchases and expenses")} />
          <Tile label={tr("To pay")} value={formatPaise(sum((r) => r.toPayPaise))} note={left ? tr("{a} credit left for next month", { a: formatPaise(left) }) : tr("Collected minus input credit")} />
        </div>
        {ds[0]?.gstType === "regular" && <ul className="flex list-disc flex-col gap-1 pl-5 text-[13px] leading-normal text-ink-2">
          <li>{tr("Match the input credit with GSTR-2B before you file. Credit from before this period is not counted here; the GST portal has the right balance.")}</li>
          {blocked > 0 && <li>{tr("{a} GST on food and drinks is left out. It usually cannot be claimed.", { a: formatPaise(blocked) })}</li>}
          {rent > 0 && <li>{tr("{a} rent was paid without a GST number. If the landlord is not registered, you may have to pay 18% GST on it yourself (reverse charge). It is not in this total; ask your CA.", { a: formatPaise(rent) })}</li>}
        </ul>}
        <TableShell label={tr("HSN and SAC summary")} minW={640}>
          <div role="row" className={`${TABLE_HEAD} grid-cols-[80px_2fr_60px_repeat(4,1fr)]`}><span role="columnheader">{tr("Code")}</span><span role="columnheader">{tr("What")}</span><span role="columnheader" className="text-right">{tr("Rate")}</span><span role="columnheader" className="text-right">{tr("Taxable")}</span><span role="columnheader" className="text-right">{tr("CGST")}</span><span role="columnheader" className="text-right">{tr("SGST")}</span><span role="columnheader" className="text-right">{tr("IGST")}</span></div>
          {ds.flatMap((r) => r.hsn).map((h, i) => <div role="row" key={i} className={`${TABLE_ROW} grid-cols-[80px_2fr_60px_repeat(4,1fr)] tabular-nums`}><span role="cell" className="font-mono">{h.code}</span><span role="cell">{h.what}</span><span role="cell" className="text-right">{h.rate}%</span><span role="cell" className="text-right">{formatPaise(h.taxablePaise)}</span><span role="cell" className="text-right">{formatPaise(h.cgstPaise)}</span><span role="cell" className="text-right">{formatPaise(h.sgstPaise)}</span><span role="cell" className="text-right">{formatPaise(h.igstPaise ?? 0)}</span></div>)}
        </TableShell>
        <button type="button" className={btnClass("primary", "w-fit")} onClick={() => { setFmt("GSTR-1 JSON"); setTab("Export"); }}>{tr("Choose GSTR-1 JSON to download")}</button>
      </>}
      {tab === "Export" && (
        <div className="flex flex-wrap items-start gap-6">
          <div className="flex min-w-0 flex-[999_1_560px] flex-col gap-5">
            <section className={ASIDE_CARD}><h2 className="m-0 font-sans text-[17px] font-[650]">{tr("1. Which period")}</h2>
              <div role="group" aria-label={tr("Period type")} className="flex gap-0.5 self-start rounded-full border border-line bg-[#f2efe8] p-[3px]">{(["Month", "Quarter"] as const).map((p) => <button key={p} type="button" aria-pressed={per === p} onClick={() => setPer(p)} className={pill(per === p)}>{tr(p)}</button>)}</div>
              <div role="group" aria-label={tr("Month")} className="flex flex-wrap gap-2">{[shiftMonth(cur, -2), shiftMonth(cur, -1), cur].map((m) => <button key={m} type="button" aria-pressed={month === m} onClick={() => setMonth(m)} className={`min-h-10 cursor-pointer rounded-full border px-3.5 text-sm font-semibold ${month === m ? "border-ink bg-ink text-paper" : "border-line-strong bg-white text-ink"}`}>{mLong(m)}{m === cur ? tr(" · running") : ""}</button>)}</div>
              <span className={HINT}>{tr("Period: {a}. For a running month the file shows today’s numbers.", { a: label })}</span></section>
            <section className={ASIDE_CARD}><h2 className="m-0 font-sans text-[17px] font-[650]">{tr("2. What to export")}</h2>
              <div className="grid grid-cols-[repeat(auto-fit,minmax(min(260px,100%),1fr))] gap-2.5">
                {ITEMS.map((i) => <button key={i.key} type="button" aria-pressed={sel[i.key]} onClick={() => setSel({ ...sel, [i.key]: !sel[i.key] })} className={`flex min-h-16 cursor-pointer items-start gap-3 rounded-xl border-[1.5px] px-3.5 py-3 text-left ${sel[i.key] ? "border-ink bg-white" : "border-line bg-paper"}`}><span className={`mt-px inline-flex size-[22px] flex-none items-center justify-center rounded-md border-2 text-sm font-bold text-white ${sel[i.key] ? "border-ink bg-ink" : "border-[#8a8478] bg-white"}`}>{sel[i.key] ? "✓" : ""}</span><span className="flex flex-col gap-0.5"><span className="text-[15px] font-[650]">{tr(i.name)}</span><span className="text-[13px] leading-snug text-ink-2">{tr(i.note)}</span></span></button>)}
                <div aria-disabled className="flex min-h-16 cursor-not-allowed items-start gap-3 rounded-xl border-[1.5px] border-line bg-[#f2efe8] px-3.5 py-3 opacity-70"><span className="mt-px inline-flex size-[22px] flex-none rounded-md border-2 border-[#c9c3b6] bg-[#efece5]" /><span className="flex flex-col gap-0.5"><span className="text-[15px] font-[650]">{tr("Expenses")}</span><span className="text-[13px] text-ink-2">{tr("Not used now. Kept for later, so it is switched off.")}</span></span></div>
              </div></section>
            <section className={ASIDE_CARD}><h2 className="m-0 font-sans text-[17px] font-[650]">{tr("3. File format")}</h2>
              <div className="grid grid-cols-[repeat(auto-fit,minmax(min(200px,100%),1fr))] gap-2.5">{FORMATS.map((f) => <button key={f.key} type="button" aria-pressed={fmt === f.key} onClick={() => setFmt(f.key)} className={`flex min-h-16 cursor-pointer flex-col gap-[3px] rounded-xl border-[1.5px] px-3.5 py-3 text-left ${fmt === f.key ? "border-ink bg-white" : "border-line bg-paper"}`}><span className="text-[15px] font-[650]">{f.key}</span><span className="text-[13px] leading-snug text-ink-2">{tr(f.note)}</span></button>)}</div></section>
            {fmt === "Tally XML" && (
              <section className={ASIDE_CARD}><h2 className="m-0 font-sans text-[17px] font-[650]">{tr("Tally setup")}</h2>
                <p className="m-0 text-sm text-ink-2">{tr("The file creates any ledger your Tally company does not have. To post into ledgers you already have, type their exact names here once. KEPLIX remembers them.")}</p>
                <div className="grid gap-2.5 sm:grid-cols-2">{LEDGERS.map(([k, l]) => <div key={k} className="flex flex-col gap-1.5"><label htmlFor={`led-${k}`} className={FIELD_LABEL}>{tr(l)}</label><input id={`led-${k}`} disabled={!owner} value={names[k] ?? ""} onChange={(e) => setDraft({ ...(ledgersQ.data ?? {}), ...(draft ?? {}), [k]: e.target.value })} className={FIELD_INPUT} /></div>)}</div>
                {owner ? <button type="button" className={btnClass("secondary", "w-fit")} disabled={!draft || saveNames.isPending} onClick={() => draft && saveNames.mutate({ ...(ledgersQ.data ?? {}), ...draft })}>{tr("Save ledger names")}</button> : <span className={HINT}>{tr("Only the owner changes ledger names.")}</span>}
                <ol className="m-0 flex list-decimal flex-col gap-1 rounded-xl bg-[#f2efe8] p-4 pl-9 text-sm leading-normal"><li>{tr("Download the Tally XML file from here.")}</li><li>{tr("In TallyPrime: Import, then Transactions, then choose this file.")}</li><li>{tr("Set “Behaviour of import” to “Combine opening balance” or “Ignore duplicates”, then accept.")}</li><li>{tr("Check the count Tally shows against the number of records here.")}</li></ol></section>
            )}
            <section className={ASIDE_CARD}><h2 className="m-0 font-sans text-[17px] font-[650]">{tr("4. Share with your CA")}</h2>
              <div className="flex max-w-md flex-col gap-1.5"><label htmlFor="ae-mail" className={FIELD_LABEL}>{tr("CA email")}</label><input id="ae-mail" type="email" value={email} onChange={(e) => setEmail(e.target.value)} className={FIELD_INPUT} /></div>
              <button type="button" className={btnClass("secondary", "w-fit")} disabled={!/^\S+@\S+\.\S+$/.test(email) || log.isPending} onClick={() => { log.mutate({ formats: ["Link"], kind: "share", email }); window.location.href = `mailto:${email}?subject=${encodeURIComponent(`Accounts export for ${label}`)}&body=${encodeURIComponent("Please find the export attached (download it from KEPLIX first).")}`; }}>{tr("Email this to my CA")}</button>
              <span className={HINT}>{tr("Download the file, then attach it. Your CA can also get a login with the Accountant role (read, record payments, export; no salary or customer phone numbers). Switch it on in Roles and permissions.")}</span></section>
          </div>
          <aside className="sticky top-4 flex min-w-0 flex-[1_1_320px] flex-col gap-4">
            <section className={`${ASIDE_CARD} gap-2.5`}><h2 className="m-0 font-sans text-[17px] font-[650]">{tr("Your export")}</h2>
              {([[tr("Period"), per === "Month" ? label : label], [tr("Contains"), chosen.length ? tr("{a} items", { a: chosen.length }) : tr("Nothing picked")], [tr("Format"), fmt]] as const).map(([k, v]) => <div key={k} className="flex justify-between gap-3 text-sm"><span className="text-ink-2">{k}</span><span className="text-right font-[650]">{v}</span></div>)}
              <button type="button" className={btnClass("primary")} disabled={busy || (chosen.length === 0 && fmt !== "GSTR-1 JSON")} onClick={() => void download()}>{busy ? tr("Preparing…") : tr("Download {a}", { a: fmt })}</button>
              {problems.length > 0 && <div role="alert" className="flex flex-col gap-1 text-sm"><b>{tr("Fix these before filing:")}</b>{problems.map((p) => <span key={p}>{p}</span>)}</div>}
              <span className={FOOT_NOTE}>{tr("Every export is saved in the audit log with who made it.")}</span></section>
            <span className="text-[13px] leading-normal text-ink-2">{me?.role.key === "accountant" ? tr("Accountant view: you can make and download exports and record payments. You cannot change bills, prices or the ledger names.") : tr("Only the Owner and the Accountant can make exports.")}</span>
          </aside>
        </div>
      )}
      <TableShell label={tr("Last exports")} minW={560}>
        <div className="border-b border-line px-4 py-3"><h2 className="m-0 font-sans text-[17px] font-[650]">{tr("Last exports")}</h2></div>
        <div role="row" className={`${TABLE_HEAD} grid-cols-[130px_1.2fr_1.2fr_1fr]`}><span role="columnheader">{tr("Date")}</span><span role="columnheader">{tr("Period")}</span><span role="columnheader">{tr("Format")}</span><span role="columnheader">{tr("Made by")}</span></div>
        {(hist.data ?? []).map((x, i) => <div role="row" key={i} className={`${TABLE_ROW} grid-cols-[130px_1.2fr_1.2fr_1fr] text-sm`}><span role="cell">{new Date(x.at).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}</span><span role="cell">{mLong(x.month)}</span><span role="cell">{x.formats.join(", ")}</span><span role="cell">{x.by}</span></div>)}
        {(hist.data ?? []).length === 0 && <div className="px-4 py-6 text-center text-ink-2">{tr("No exports yet.")}</div>}
      </TableShell>
    </Page>
  );
}
