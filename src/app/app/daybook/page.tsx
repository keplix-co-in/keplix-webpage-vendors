"use client";
import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useCan, useMe } from "@/hooks/useMe";
import { fmtQty, fmtTime, todayIST } from "@/lib/dates";
import { formatPaise } from "@/lib/money";
import { ErrorNote, Loading } from "@/components/ui";
import { ALink, Chip, NoAccess, Page, TABLE_HEAD, TABLE_ROW, TableShell, TILE_GRID, Tile, TitleBlock, btnClass } from "@/components/work";

type Kind = "bill" | "payment" | "expense" | "purchase" | "supplier" | "stock";
const GRID = "grid-cols-[70px_minmax(0,1fr)_minmax(0,2fr)_minmax(0,1fr)]";
const LABEL: Record<Kind, string> = { bill: "Bill", payment: "Payment", expense: "Expense", purchase: "Purchase", supplier: "Supplier payment", stock: "Stock" };
const addDay = (d: string, n: number) => new Date(new Date(`${d}T00:00:00Z`).getTime() + n * 86_400_000).toISOString().slice(0, 10);

function DayBook() {
  const can = useCan(); const { data: me } = useMe();
  const allowed = can(["expenses.view", "cash.close", "reports.view"]);
  const [date, setDate] = useState(useSearchParams().get("date") ?? todayIST());
  const [only, setOnly] = useState<Kind | "all">("all");
  const q = useQuery({ queryKey: ["daybook", date], queryFn: () => api.daybook(date), enabled: allowed });
  if (!allowed) return <Page><NoAccess need="Day book" role={me?.role.name} person={me?.user.name} /></Page>;
  const d = q.data;
  const entries: { kind: Kind; key: string; time: string; what: string; detail: string; href: string; amt?: number; status?: string }[] = d ? [
    ...d.bills.map((b) => ({ kind: "bill" as Kind, key: `b${b.id}`, time: "", what: `Bill #${b.number}`, detail: b.customer?.name ?? "—", href: `/app/bills/${b.id}`, amt: b.totalPaise, status: b.status })),
    ...d.payments.map((p) => ({ kind: "payment" as Kind, key: `p${p.id}`, time: fmtTime(p.createdAt), what: `${p.method.toUpperCase()} payment`, detail: `Against bill`, href: `/app/bills/${p.billId}`, amt: p.amountPaise, status: p.status })),
    ...d.expenses.map((e) => ({ kind: "expense" as Kind, key: `e${e.id}`, time: "", what: e.category?.name ?? "Expense", detail: [e.paidTo, e.note, e.paidFrom].filter(Boolean).join(" · "), href: "/app/expenses", amt: -e.amountPaise })),
    ...d.purchases.map((p) => ({ kind: "purchase" as Kind, key: `u${p.id}`, time: "", what: `Purchase #${p.billNo}`, detail: p.supplier?.name ?? "—", href: `/app/purchases/${p.id}`, amt: p.totalPaise })),
    ...d.supplierPayments.map((p) => ({ kind: "supplier" as Kind, key: `s${p.id}`, time: fmtTime(p.createdAt), what: "Supplier payment", detail: p.mode.toUpperCase(), href: `/app/suppliers/${p.supplierId}`, amt: p.amountPaise })),
    ...d.stockMovements.map((m) => ({ kind: "stock" as Kind, key: `m${m.id}`, time: "", what: m.part?.name ?? "Part", detail: `${m.type} ${m.qty > 0 ? "+" : ""}${fmtQty(m.qty)}`, href: `/app/parts/${m.partId}` })),
  ] : [];
  const shown = entries.filter((e) => only === "all" || e.kind === only);
  const conf = (d?.payments ?? []).filter((p) => p.status === "confirmed");
  const sum = (l: { amountPaise?: number }[]) => l.reduce((s, p) => s + (p.amountPaise ?? 0), 0);
  const upi = sum(conf.filter((p) => p.method === "upi")), cash = sum(conf.filter((p) => p.method === "cash")), collected = sum(conf);
  const pct = (n: number) => (collected ? `${(Math.round((n / collected) * 1000) / 10).toString()}%` : "0%");
  const kinds = (Object.keys(LABEL) as Kind[]).filter((k) => entries.some((e) => e.kind === k));
  return (
    <Page>
      <TitleBlock title="Day book" subtitle="Everything that happened on one day: bills, payments, expenses, purchases and stock.">
        {can("cash.close") && <ALink href="/app/cash">Go to Daily closing</ALink>}
      </TitleBlock>
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" className={btnClass("small")} aria-label="Previous day" onClick={() => setDate(addDay(date, -1))}>‹</button>
        <input type="date" aria-label="Day" max={todayIST()} value={date} onChange={(e) => e.target.value && setDate(e.target.value)} className="h-10 rounded-[10px] border border-line-strong bg-white px-2 text-sm" />
        <button type="button" className={btnClass("small")} aria-label="Next day" disabled={date >= todayIST()} onClick={() => setDate(addDay(date, 1))}>›</button>
        <span className="text-sm text-ink-2">Showing: <strong>{new Date(`${date}T00:00:00Z`).toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })}</strong></span>
      </div>
      {q.isLoading && <Loading />}<ErrorNote error={q.error} />
      {d && (
        <>
          <div className={TILE_GRID}>
            <Tile label="Billed" value={formatPaise(d.bills.filter((b) => b.status !== "cancelled").reduce((s, b) => s + (b.totalPaise ?? 0), 0))} note={`${d.bills.length} bills`} />
            <Tile label="Collected" value={formatPaise(collected)} note={`${conf.length} payments`} color="#15803d" />
            <Tile label="Expenses" value={formatPaise(sum(d.expenses))} note={`${d.expenses.length} entries`} color="#b42318" />
            <Tile label="Purchases" value={formatPaise(sum(d.purchases.map((p) => ({ amountPaise: p.totalPaise }))))} note={`${d.purchases.length} entries`} />
          </div>
          <section aria-labelledby="l-h" className="flex flex-col gap-3.5">
            <h2 id="l-h" className="m-0 font-sans text-[17px] font-[650] tracking-normal">Timeline</h2>
            <div role="group" aria-label="Show only" className="flex flex-wrap gap-2">
              {(["all", ...kinds] as const).map((k) => <button key={k} type="button" aria-pressed={only === k} onClick={() => setOnly(k)} className={`min-h-10 rounded-full border px-3.5 text-sm font-semibold ${only === k ? "border-ink bg-ink text-paper" : "border-line-strong bg-white"}`}>{k === "all" ? "Everything" : LABEL[k]}</button>)}
            </div>
            {entries.length === 0 ? <p className="m-0 rounded-2xl border border-dashed border-line p-6 text-center text-sm text-ink-2">Nothing happened on this day.</p> : (
              <TableShell label="Day book entries" minW={640}>
                <div role="row" className={`${TABLE_HEAD} ${GRID}`}><span role="columnheader">Time</span><span role="columnheader">What</span><span role="columnheader">Details</span><span role="columnheader" className="text-right">Amount</span></div>
                {shown.map((e) => (
                  <Link key={e.key} role="row" href={e.href} className={`${TABLE_ROW} ${GRID} text-[15px] text-ink no-underline hover:bg-paper`}>
                    <span role="cell" className="text-sm tabular-nums text-ink-2">{e.time || "—"}</span>
                    <span role="cell" className="font-semibold">{e.what}</span>
                    <span role="cell" className="flex flex-wrap items-center gap-2 text-ink-2">{e.detail}{e.status && <Chip status={e.status === "issued" ? "issued" : e.status} />}</span>
                    <span role="cell" className={`text-right font-[650] tabular-nums ${e.amt !== undefined && e.amt < 0 ? "text-bad" : ""}`}>{e.amt === undefined ? "" : formatPaise(e.amt)}</span>
                  </Link>
                ))}
              </TableShell>
            )}
          </section>
          {collected > 0 && (
            <section aria-labelledby="sp-h" className="flex max-w-xl flex-col gap-3 rounded-2xl border border-line bg-white p-[18px]">
              <h2 id="sp-h" className="m-0 font-sans text-[17px] font-[650] tracking-normal">Money in, by mode</h2>
              <div role="img" aria-label={`UPI ${formatPaise(upi)}, cash ${formatPaise(cash)}`} className="flex h-3 overflow-hidden rounded-full bg-[#f2efe8]"><div style={{ width: `${(upi / collected) * 100}%`, background: "#15803d" }} /><div style={{ width: `${(cash / collected) * 100}%`, background: "#17140f" }} /></div>
              <div className="flex justify-between text-[15px]"><span>UPI ({pct(upi)})</span><span className="tabular-nums">{formatPaise(upi)}</span></div>
              <div className="flex justify-between text-[15px]"><span>Cash ({pct(cash)})</span><span className="tabular-nums">{formatPaise(cash)}</span></div>
              <div className="flex justify-between text-[15px] font-bold"><span>Collected</span><span className="tabular-nums">{formatPaise(collected)}</span></div>
            </section>
          )}
        </>
      )}
    </Page>
  );
}
export default function DayBookPage() { return <Suspense fallback={<Loading />}><DayBook /></Suspense>; }
