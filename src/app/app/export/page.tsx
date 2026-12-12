"use client";
import { useState } from "react";
import { useMutation, useQueries, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, type GstReport } from "@/lib/api";
import { useCan, useMe } from "@/hooks/useMe";
import { ErrorNote, Loading } from "@/components/ui";
import { ASIDE_CARD, FIELD_INPUT, FIELD_LABEL, HINT, NoAccess, Page, TABLE_HEAD, TABLE_ROW, TableShell, TILE_GRID, Tile, TitleBlock, btnClass } from "@/components/work";
import { formatPaise } from "@/lib/money";
import { monthIST, shiftMonth } from "@/lib/dates";
import { downloadCsv } from "@/lib/moneyUi";

const H = "grid-cols-[.7fr_2fr_.5fr_repeat(4,1fr)]";
const mLong = (m: string) => new Date(`${m}-01T00:00:00+05:30`).toLocaleDateString("en-IN", { month: "long", year: "numeric" });
const sum = (rs: GstReport[], f: (r: GstReport) => number) => rs.reduce((s, r) => s + f(r), 0);
const save = (name: string, type: string, text: string) => { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click(); URL.revokeObjectURL(a.href); };

export default function AccountantExport() {
  const can = useCan(); const { data: me } = useMe(); const qc = useQueryClient();
  const allowed = can("reports.view");
  const [period, setPeriod] = useState<"month" | "quarter">("month"); const [email, setEmail] = useState(""); const [auto, setAuto] = useState(false); const [sent, setSent] = useState("");
  const cur = monthIST(); const months = period === "month" ? [shiftMonth(cur, -1)] : [shiftMonth(cur, -3), shiftMonth(cur, -2), shiftMonth(cur, -1)];
  const reps = useQueries({ queries: months.map((m) => ({ queryKey: ["gst", m], queryFn: () => api.gstReport(m), enabled: allowed })) });
  const hist = useQuery({ queryKey: ["export", "history"], queryFn: () => api.exportHistory(), enabled: allowed });
  const label = period === "month" ? mLong(months[0]!) : `${new Date(`${months[0]}-01T00:00:00+05:30`).toLocaleDateString("en-IN", { month: "short" })}–${new Date(`${months[2]}-01T00:00:00+05:30`).toLocaleDateString("en-IN", { month: "short", year: "numeric" })}`;
  const log = useMutation({ mutationFn: (v: { formats: string[]; kind?: "download" | "share"; email?: string }) => api.logExport({ month: months[months.length - 1]!, formats: v.formats, by: me?.user.name ?? "", kind: v.kind, email: v.email }), onSuccess: () => void qc.invalidateQueries({ queryKey: ["export"] }) });
  if (!allowed) return <Page><NoAccess need="Accountant export" role={me?.role.name} person={me?.user.name} /></Page>;
  const ds = reps.map((r) => r.data).filter((x): x is GstReport => !!x);
  const ready = ds.length === months.length;
  const taxable = sum(ds, (r) => r.taxableSalesPaise); const gst = sum(ds, (r) => r.gstCollectedPaise);
  const b2b = ds.reduce((s, r) => s + (r.gstr1[0]?.invoices ?? 0), 0); const b2c = ds.reduce((s, r) => s + (r.gstr1[1]?.invoices ?? 0), 0); const cn = sum(ds, (r) => r.creditNoteCount);
  const hsn = new Map<string, GstReport["hsn"][number]>();
  for (const r of ds) for (const h of r.hsn) { const k = `${h.code}|${h.rate}`; const c = hsn.get(k); hsn.set(k, c ? { ...c, taxablePaise: c.taxablePaise + h.taxablePaise, cgstPaise: c.cgstPaise + h.cgstPaise, sgstPaise: c.sgstPaise + h.sgstPaise, taxPaise: c.taxPaise + h.taxPaise } : h); }
  const hs = [...hsn.values()];
  const from = `${months[0]}-01`; const to = `${months[months.length - 1]}-31`;
  const dl = async (fmt: string) => {
    if (fmt === "GSTR-1 JSON") save(`gstr1-${months[0]}.json`, "application/json", JSON.stringify({ gstin: ds[0]?.gstin, period: label, gstr1: ds.map((r) => ({ month: r.month, summary: r.gstr1 })), hsn: hs }, null, 2));
    else {
      const bills = await api.billsExport({ from, to: to.slice(0, 7) + "-" + String(new Date(Number(months[months.length - 1]!.slice(0, 4)), Number(months[months.length - 1]!.slice(5)), 0).getDate()).padStart(2, "0") });
      if (fmt === "Excel sales register") downloadCsv(`sales-register-${months[0]}.csv`, bills);
      else save(`sales-${months[0]}.xml`, "application/xml", `<?xml version="1.0"?><ENVELOPE><BODY><IMPORTDATA><REQUESTDATA>${bills.map((b) => `<TALLYMESSAGE><VOUCHER VCHTYPE="Sales" ACTION="Create"><DATE>${String(b.date).replace(/-/g, "")}</DATE><VOUCHERNUMBER>${b.number}</VOUCHERNUMBER><PARTYLEDGERNAME>${String(b.customer).replace(/[<&>]/g, "")}</PARTYLEDGERNAME><AMOUNT>${Number(b.totalPaise) / 100}</AMOUNT></VOUCHER></TALLYMESSAGE>`).join("")}</REQUESTDATA></IMPORTDATA></BODY></ENVELOPE>`);
    }
    log.mutate({ formats: [fmt] });
  };
  const FORMATS = [["GSTR-1 JSON", "Upload straight to the GST portal."], ["Excel sales register", "One row per invoice line. Opens in Excel and Google Sheets."], ["Tally XML", "Import into Tally Prime as sales vouchers."]];
  return (
    <Page>
      <TitleBlock title="Accountant export" subtitle="Give your CA everything needed for GST filing in one download.">
        <button type="button" className={btnClass("primary")} disabled={!ready} onClick={() => void dl("Excel sales register")}>Download export</button>
      </TitleBlock>
      <div role="group" aria-label="Period" className="flex gap-0.5 self-start rounded-full border border-line bg-[#f2efe8] p-[3px]">
        {(["month", "quarter"] as const).map((p) => <button key={p} type="button" aria-pressed={period === p} onClick={() => setPeriod(p)} className={`min-h-10 rounded-full px-4 text-sm font-[650] ${period === p ? "bg-ink text-paper" : "text-ink"}`}>{p === "month" ? `Month · ${mLong(shiftMonth(cur, -1))}` : `Quarter · ${new Date(`${shiftMonth(cur, -3)}-01T00:00:00+05:30`).toLocaleDateString("en-IN", { month: "short" })}–${new Date(`${shiftMonth(cur, -1)}-01T00:00:00+05:30`).toLocaleDateString("en-IN", { month: "short", year: "numeric" })}`}</button>)}
      </div>
      {reps.some((r) => r.isLoading) && <Loading />}<ErrorNote error={reps.find((r) => r.error)?.error ?? log.error} />
      <div className={TILE_GRID}>
        <Tile label="Invoices" value={String(b2b + b2c)} note={label} /><Tile label="Taxable sales" value={formatPaise(taxable)} note="Before GST" />
        <Tile label="GST collected" value={formatPaise(gst)} note="CGST + SGST" /><Tile label="Invoice value" value={formatPaise(taxable + gst)} note="With GST" />
      </div>
      <section className="flex flex-col gap-3 rounded-2xl border border-line bg-white p-5"><h2 className="m-0 font-sans text-[17px] font-[650]">Formats</h2>
        {FORMATS.map(([t, d]) => <div key={t} className="flex flex-wrap items-center justify-between gap-3 border-t border-[#f0ece4] pt-3 first:border-t-0 first:pt-0"><div className="flex flex-col"><b>{t}</b><span className="text-sm text-ink-2">{d}</span></div><button type="button" className={btnClass("small")} disabled={!ready} onClick={() => void dl(t)}>Download</button></div>)}</section>
      <section className="flex flex-col gap-3 rounded-2xl border border-line bg-white p-5"><h2 className="m-0 font-sans text-[17px] font-[650]">What is included</h2>
        {([["Sales invoices", "B2B and B2C, with GSTIN where given", true], ["HSN and SAC summary", "Needed for GSTR-1 table 12", true], ["Credit notes", `${cn} ${period === "quarter" ? "in this quarter" : "this month"}`, true], ["Payment split", "UPI, cash and udhaar", true], ["Expenses list", "As entered in Expenses", true], ["Purchase bills for parts", "Purchase GST is counted in the input credit. The bills themselves are not in this file.", false]] as const).map(([t, d, ok]) => <div key={t} className="flex items-start gap-3"><span className="grid size-6 flex-none place-items-center rounded-full text-sm font-bold" style={{ background: ok ? "#d8f3e1" : "#fdf0c8", color: ok ? "#135c32" : "#7a4b05" }}>{ok ? "✓" : "–"}</span><div className="flex flex-col"><b className="text-[15px]">{t}</b><span className="text-sm text-ink-2">{d}</span></div></div>)}
        <div className="grid gap-2 text-sm sm:grid-cols-3"><span><b>B2B · customer has a GSTIN</b><br />{b2b}</span><span><b>B2C · no GSTIN</b><br />{b2c}</span><span><b>Credit notes</b><br />{cn}</span></div>
        <span className={HINT}>B2B invoices are listed one by one in GSTR-1. B2C are summed up.</span></section>
      <TableShell label="HSN and SAC summary" minW={760}>
        <div className="border-b border-line px-4 py-3"><h2 className="m-0 font-sans text-[17px] font-[650]">HSN and SAC summary · {label}</h2></div>
        <div role="row" className={`${TABLE_HEAD} ${H}`}><span role="columnheader">Code</span><span role="columnheader">Description</span><span role="columnheader">Unit</span><span role="columnheader" className="text-right">Taxable</span><span role="columnheader" className="text-right">CGST 9%</span><span role="columnheader" className="text-right">SGST 9%</span><span role="columnheader" className="text-right">Total</span></div>
        {hs.map((h) => <div role="row" key={h.code + h.rate} className={`${TABLE_ROW} ${H} tabular-nums`}><span role="cell" className="font-mono">{h.code}</span><span role="cell">{h.what}</span><span role="cell">NOS</span><span role="cell" className="text-right">{formatPaise(h.taxablePaise)}</span><span role="cell" className="text-right">{formatPaise(h.cgstPaise)}</span><span role="cell" className="text-right">{formatPaise(h.sgstPaise)}</span><span role="cell" className="text-right font-semibold">{formatPaise(h.taxablePaise + h.taxPaise)}</span></div>)}
        <p className="m-0 px-4 py-3 text-[13px] text-muted">Preview only. The full file has every invoice line. Rates here are as set in your Catalogue.</p>
      </TableShell>
      <TableShell label="Download history" minW={560}>
        <div className="border-b border-line px-4 py-3"><h2 className="m-0 font-sans text-[17px] font-[650]">Download history</h2></div>
        <div role="row" className={`${TABLE_HEAD} grid-cols-4`}><span role="columnheader">When</span><span role="columnheader">Period</span><span role="columnheader">Formats</span><span role="columnheader">By</span></div>
        {(hist.data ?? []).map((x, i) => <div role="row" key={i} className={`${TABLE_ROW} grid-cols-4`}><span role="cell">{new Date(x.at).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}</span><span role="cell">{mLong(x.month)}</span><span role="cell">{x.formats.join(", ")}</span><span role="cell">{x.by}</span></div>)}
        {(hist.data ?? []).length === 0 && <div className="px-4 py-6 text-center text-ink-2">No downloads yet.</div>}
      </TableShell>
      <section className={ASIDE_CARD}><h2 className="m-0 font-sans text-[17px] font-[650]">Share with your CA</h2>
        <div className="flex max-w-md flex-col gap-1.5"><label htmlFor="ex-mail" className={FIELD_LABEL}>CA email</label><input id="ex-mail" type="email" value={email} onChange={(e) => setEmail(e.target.value)} className={FIELD_INPUT} /></div>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="size-5" checked={auto} onChange={(e) => setAuto(e.target.checked)} />Send last month’s files automatically on the 5th</label>
        <span className={HINT}>Your CA gets a secure link that works for 7 days. No login needed.</span>
        <button type="button" className={btnClass("primary")} disabled={!/^\S+@\S+\.\S+$/.test(email) || log.isPending} onClick={() => { log.mutate({ formats: ["Link"], kind: "share", email }); setSent(email); window.location.href = `mailto:${email}?subject=${encodeURIComponent(`GST export for ${label}`)}`; }}>Send to CA</button>
        {sent && <span role="status" className="text-sm font-semibold text-ok">Email opened for {sent}.</span>}
      </section>
    </Page>
  );
}
