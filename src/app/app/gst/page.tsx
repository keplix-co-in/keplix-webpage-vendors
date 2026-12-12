"use client";
import { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useCan, useMe } from "@/hooks/useMe";
import { ErrorNote, Loading } from "@/components/ui";
import { ALink, ASIDE_CARD, FIELD_INPUT, FIELD_LABEL, FOOT_NOTE, HINT, NoAccess, Page, TABLE_HEAD, TABLE_ROW, TableShell, TILE_GRID, Tile, TitleBlock, btnClass } from "@/components/work";
import { formatPaise } from "@/lib/money";
import { monthIST, shiftMonth } from "@/lib/dates";
import { downloadCsv } from "@/lib/moneyUi";

const mName = (m: string, short = false) => new Date(`${m}-01T00:00:00+05:30`).toLocaleDateString("en-IN", { month: short ? "short" : "long", year: "numeric" });
const r2 = (p: number) => p / 100;
const G1 = "grid-cols-[minmax(0,1.6fr)_repeat(5,minmax(0,1fr))]"; const GH = "grid-cols-[minmax(0,.8fr)_minmax(0,1.5fr)_repeat(5,minmax(0,.9fr))]";

export default function GstReports() {
  const can = useCan(); const { data: me } = useMe();
  const allowed = can("reports.view");
  const [month, setMonth] = useState(monthIST()); const [email, setEmail] = useState(""); const [sentTo, setSentTo] = useState("");
  const q = useQuery({ queryKey: ["gst", month], queryFn: () => api.gstReport(month), enabled: allowed });
  const log = useMutation({ mutationFn: (v: { formats: string[]; kind: "download" | "share"; email?: string }) => api.logExport({ month, formats: v.formats, by: me?.user.name ?? "", kind: v.kind, email: v.email }) });
  if (!allowed) return <Page><NoAccess need="GST reports" role={me?.role.name} person={me?.user.name} /></Page>;
  const d = q.data;
  const next = shiftMonth(month, 1);
  const excel = () => { if (!d) return; downloadCsv(`gst-${month}.csv`, [...d.gstr1.map((r) => ({ Section: "GSTR-1", Type: r.type, Invoices: r.invoices, Taxable: r2(r.taxablePaise), CGST: r2(r.cgstPaise), SGST: r2(r.sgstPaise), Tax: r2(r.taxPaise) })), ...d.hsn.map((h) => ({ Section: "HSN/SAC", Type: `${h.code} ${h.what} ${h.rate}%`, Invoices: "", Taxable: r2(h.taxablePaise), CGST: r2(h.cgstPaise), SGST: r2(h.sgstPaise), Tax: r2(h.taxPaise) }))]); log.mutate({ formats: ["Excel"], kind: "download" }); };
  const json = () => { if (!d) return; const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([JSON.stringify(d, null, 2)], { type: "application/json" })); a.download = `gst-${month}.json`; a.click(); URL.revokeObjectURL(a.href); log.mutate({ formats: ["JSON"], kind: "download" }); };
  const share = () => { log.mutate({ formats: ["Link"], kind: "share", email }, { onSuccess: () => setSentTo(email) }); window.location.href = `mailto:${email}?subject=${encodeURIComponent(`GST numbers for ${mName(month)}`)}&body=${encodeURIComponent(`Taxable sales ${formatPaise(d?.taxableSalesPaise ?? 0)}, GST collected ${formatPaise(d?.gstCollectedPaise ?? 0)}, input credit ${formatPaise(d?.inputCreditPaise ?? 0)}, to pay ${formatPaise(d?.toPayPaise ?? 0)}.`)}`; };
  const t = (rows: { taxablePaise: number; cgstPaise: number; sgstPaise: number; taxPaise: number }[]) => rows.reduce((s, r) => s + r.taxablePaise, 0);
  void t;
  return (
    <Page>
      <TitleBlock title="GST reports" subtitle={`Your GST numbers for ${mName(month)}, ready for your CA. Check them, then download or share.`}>
        <ALink href="/app/export">Accountant export</ALink>
        <a href="#share-ca" className={btnClass("secondary")}>Share with CA</a>
        <button type="button" className={btnClass("secondary")} disabled={!d} onClick={excel}>Download Excel</button>
        <button type="button" className={btnClass("secondary")} disabled={!d} onClick={json}>Download JSON</button>
      </TitleBlock>
      <div role="group" aria-label="Month" className="flex gap-0.5 self-start rounded-full border border-line bg-[#f2efe8] p-[3px]">
        {[shiftMonth(monthIST(), -1), monthIST()].map((m) => <button key={m} type="button" aria-current={m === month ? "page" : undefined} onClick={() => setMonth(m)} className={`min-h-10 rounded-full px-4 text-sm font-[650] ${m === month ? "bg-ink text-paper" : "text-ink"}`}>{mName(m)}</button>)}
      </div>
      {q.isLoading && <Loading />}<ErrorNote error={q.error ?? log.error} />
      {d && <>
        <p className="m-0 text-sm text-ink-2"><b className="text-ink">GSTIN</b> <span className="font-mono">{d.gstin ?? "not added yet"}</span> · {d.gstType[0]!.toUpperCase()}{d.gstType.slice(1)} · {d.name}</p>
        {d.gstType !== "regular" && <p role="status" className="m-0 rounded-xl bg-[#fdf0c8] px-4 py-3 text-[#7a4b05]">This garage is not on regular GST, so no GST is charged on bills. Change it in <Link href="/app/settings/garage" className="font-semibold">Garage profile</Link>.</p>}
        <p className="m-0 text-sm text-ink-2">Garage OS prepares the numbers; filing on the GST portal is done by you or your CA. GSTR-1 is due 11 {new Date(`${next}-01T00:00:00+05:30`).toLocaleDateString("en-IN", { month: "short" })}, GSTR-3B is due 20 {new Date(`${next}-01T00:00:00+05:30`).toLocaleDateString("en-IN", { month: "short" })}.</p>
        <div className={TILE_GRID}>
          <Tile label="Taxable sales" value={formatPaise(d.taxableSalesPaise)} note={`After credit notes · ${d.invoiceCount} invoices`} />
          <Tile label="GST collected" value={formatPaise(d.gstCollectedPaise)} note={`CGST ${formatPaise(d.cgstPaise)} + SGST ${formatPaise(d.sgstPaise)}`} />
          <Tile label="Input credit" value={formatPaise(d.inputCreditPaise)} note="From purchases and expenses" color="#15803d" />
          <Tile label={`To pay for ${new Date(`${month}-01T00:00:00+05:30`).toLocaleDateString("en-IN", { month: "long" })}`} value={formatPaise(d.toPayPaise)} note="Collected minus input credit" color="#b42318" />
        </div>
        <TableShell label="GSTR-1 summary" minW={820}>
          <div className="border-b border-line px-4 py-3"><h2 className="m-0 font-sans text-[17px] font-[650]">GSTR-1 summary</h2><span className={HINT}>Sales you report, grouped the way the GST portal asks.</span></div>
          <div role="row" className={`${TABLE_HEAD} ${G1}`}><span role="columnheader">Type</span><span role="columnheader" className="text-right">Invoices</span><span role="columnheader" className="text-right">Taxable value</span><span role="columnheader" className="text-right">CGST</span><span role="columnheader" className="text-right">SGST</span><span role="columnheader" className="text-right">Total tax</span></div>
          {d.gstr1.map((r) => <div role="row" key={r.type} className={`${TABLE_ROW} ${G1} tabular-nums`}><span role="cell" className="font-semibold">{r.type}</span><span role="cell" className="text-right">{r.invoices}</span><span role="cell" className="text-right">{formatPaise(r.taxablePaise)}</span><span role="cell" className="text-right">{formatPaise(r.cgstPaise)}</span><span role="cell" className="text-right">{formatPaise(r.sgstPaise)}</span><span role="cell" className="text-right font-semibold">{formatPaise(r.taxPaise)}</span></div>)}
          <p className={`${FOOT_NOTE} px-4 py-3`}>B2B means sales to customers with a GSTIN, like Yadav Travels. B2C large is a single invoice over ₹2,50,000 to another state, so it is zero here. Credit notes reduce your sales.</p>
        </TableShell>
        <TableShell label="HSN and SAC summary" minW={900}>
          <div className="border-b border-line px-4 py-3"><h2 className="m-0 font-sans text-[17px] font-[650]">HSN and SAC summary</h2><span className={HINT}>What you sold, by code and tax rate. Labour is SAC 9987, parts are HSN codes.</span></div>
          <div role="row" className={`${TABLE_HEAD} ${GH}`}><span role="columnheader">Code</span><span role="columnheader">What</span><span role="columnheader" className="text-right">Rate</span><span role="columnheader" className="text-right">Taxable value</span><span role="columnheader" className="text-right">CGST</span><span role="columnheader" className="text-right">SGST</span><span role="columnheader" className="text-right">Total tax</span></div>
          {d.hsn.map((h) => <div role="row" key={h.code + h.rate} className={`${TABLE_ROW} ${GH} tabular-nums`}><span role="cell" className="font-mono">{h.code}</span><span role="cell">{h.what}</span><span role="cell" className="text-right">{h.rate}%</span><span role="cell" className="text-right">{formatPaise(h.taxablePaise)}</span><span role="cell" className="text-right">{formatPaise(h.cgstPaise)}</span><span role="cell" className="text-right">{formatPaise(h.sgstPaise)}</span><span role="cell" className="text-right font-semibold">{formatPaise(h.taxPaise)}</span></div>)}
          {d.hsn.length === 0 && <div className="px-4 py-6 text-center text-ink-2">No sales in this month.</div>}
        </TableShell>
        <section className="flex flex-col gap-3 rounded-2xl border border-line bg-white p-5">
          <div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="m-0 font-sans text-[17px] font-[650]">Tax to pay, after input credit</h2><span className={HINT}>Input credit comes from GST you paid on purchases and on expenses with a supplier GSTIN.</span></div>{can("expenses.create") && <ALink href="/app/expenses/new">Add an expense</ALink>}</div>
          <TableShell label="Tax to pay" minW={560}>
            <div role="row" className={`${TABLE_HEAD} grid-cols-4`}><span role="columnheader">Tax</span><span role="columnheader" className="text-right">Collected</span><span role="columnheader" className="text-right">Input credit</span><span role="columnheader" className="text-right">To pay</span></div>
            {([["CGST", d.cgstPaise, d.inputCgstPaise], ["SGST", d.sgstPaise, d.inputSgstPaise]] as const).map(([n, c, i]) => <div role="row" key={n} className={`${TABLE_ROW} grid-cols-4 tabular-nums`}><span role="cell" className="font-semibold">{n}</span><span role="cell" className="text-right">{formatPaise(c)}</span><span role="cell" className="text-right">{formatPaise(i)}</span><span role="cell" className="text-right font-semibold">{formatPaise(Math.max(0, c - i))}</span></div>)}
          </TableShell>
        </section>
        <section className="flex flex-col gap-3 rounded-2xl border border-line bg-white p-5">
          <div><h2 className="m-0 font-sans text-[17px] font-[650]">GSTR-3B helper</h2><span className={HINT}>Copy these into the 3B form on the portal.</span></div>
          <TableShell label="GSTR-3B helper" minW={560}>
            <div role="row" className={`${TABLE_HEAD} grid-cols-[.6fr_1.6fr_1fr_1fr]`}><span role="columnheader">Table</span><span role="columnheader">What</span><span role="columnheader" className="text-right">CGST</span><span role="columnheader" className="text-right">SGST</span></div>
            {[["3.1(a)", "Outward taxable supplies", d.cgstPaise, d.sgstPaise], ["4(A)(5)", "All other input tax credit", d.inputCgstPaise, d.inputSgstPaise]].map(([no, what, c, s]) => <div role="row" key={String(no)} className={`${TABLE_ROW} grid-cols-[.6fr_1.6fr_1fr_1fr] tabular-nums`}><span role="cell" className="font-mono">{no}</span><span role="cell">{what}</span><span role="cell" className="text-right">{formatPaise(Number(c))}</span><span role="cell" className="text-right">{formatPaise(Number(s))}</span></div>)}
          </TableShell>
        </section>
        <section id="share-ca" className={ASIDE_CARD}>
          <h2 className="m-0 font-sans text-[17px] font-[650]">Share with your CA</h2>
          <span className="text-sm text-ink-2">They get a link to {mName(month)}’s reports and the invoice list. They cannot see anything else.</span>
          <div className="flex max-w-md flex-col gap-1.5"><label htmlFor="ca-mail" className={FIELD_LABEL}>CA email</label><input id="ca-mail" type="email" value={email} onChange={(e) => setEmail(e.target.value)} className={FIELD_INPUT} /><span className={HINT}>Your accountant on the team can also download these.</span></div>
          <div className="flex flex-wrap gap-2.5"><button type="button" className={btnClass("primary")} disabled={!/^\S+@\S+\.\S+$/.test(email) || log.isPending} onClick={share}>Send to CA</button><ALink href="/app/export">Open accountant export</ALink></div>
          {sentTo && <span role="status" className="text-sm font-semibold text-ok">Email opened for {sentTo}.</span>}
        </section>
        <section className="flex flex-col gap-1.5 text-sm"><h2 className="m-0 font-sans text-[17px] font-[650]">Who can see GST reports</h2><span><b>Owner</b> and <b>Accountant</b> see and download every report.</span><span><b>Manager</b> sees daily numbers only, not GST reports.</span><span><b>Mechanic</b> sees no money.</span>{can("roles.manage") && <Link href="/app/settings/roles" className="font-semibold">Change these rules</Link>}</section>
      </>}
    </Page>
  );
}
