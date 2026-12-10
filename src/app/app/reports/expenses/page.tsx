"use client";
import { useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { ExpenseMonth } from "@/lib/team";
import { useCan, useMe } from "@/hooks/useMe";
import { daysInMonth, monthIST, shiftMonth } from "@/lib/dates";
import { formatPaise } from "@/lib/money";
import { RSection, RTile, RTiles, ReportHead, change, downloadCsv, pct } from "@/components/reports";
import { DataTable, EmptyState, ErrorState, Loading, NoAccess } from "@/components/ui";

const MONTH = (m: string) => new Date(`${m}-01T00:00:00Z`).toLocaleDateString("en-IN", { month: "long", year: "numeric", timeZone: "UTC" });
const SHORT = (m: string) => new Date(`${m}-01T00:00:00Z`).toLocaleDateString("en-IN", { month: "short", timeZone: "UTC" });
const range = (m: string) => ({ from: `${m}-01`, to: `${m}-${String(daysInMonth(m)).padStart(2, "0")}` });
const SHADES = ["#d4cec2", "#8a8274", "#c2410c"];

/** Expense report: the chosen month and the two before it, kind by kind, plus expenses as a share of sales. */
export default function ExpenseReport() {
  const can = useCan(); const me = useMe();
  const [month, setMonth] = useState(monthIST());
  const months = [shiftMonth(month, -2), shiftMonth(month, -1), month];
    const on = can("reports.view");
  const q = useQuery({ queryKey: ["report", "exp3", month], queryFn: () => api.expenseReport(range(month)) as Promise<Awaited<ReturnType<typeof api.expenseReport>> & { months: ExpenseMonth[] }>, enabled: on });
  if (!on) return <NoAccess need="Expense report" person={me.data?.user.name} role={me.data?.role.name} />;
  const loading = q.isLoading;
  const err = q.error;
  const ms = q.data?.months;
  const ready = !!ms && ms.length === 3;
  const cats = ready ? Array.from(new Map(ms.flatMap((m) => m.categories.map((c) => [c.categoryId, c.name] as const)))).map(([id, name]) => ({ id, name, v: ms.map((m) => m.categories.find((c) => c.categoryId === id)?.amountPaise ?? 0) })).sort((a, b) => b.v[2]! - a.v[2]!) : [];
  const tot = ms?.map((m) => m.totalPaise) ?? [0, 0, 0];
  const maxV = Math.max(1, ...cats.flatMap((c) => c.v));
  const biggest = cats[0];
  const salesBefore = ms?.map((m) => m.salesBeforeGstPaise) ?? [0, 0, 0];
  const exp = [q];
  return (
    <div className="flex flex-col gap-6">
      <ReportHead title="Expense report" subtitle={`What the garage spent in ${MONTH(month)}, kind by kind, against the last 3 months.`}
        csv={ready ? () => downloadCsv(`expenses-${month}`, [["Kind", ...months.map(SHORT)], ...cats.map((c) => [c.name, ...c.v.map((v) => v / 100)]), ["All expenses", ...tot.map((v) => v / 100)]]) : undefined}>
        <div className="flex items-center gap-1.5" role="group" aria-label="Month">
          <button type="button" aria-label="Previous month" onClick={() => setMonth(shiftMonth(month, -1))} className="h-11 w-11 rounded-xl border border-line-strong bg-card text-lg">‹</button>
          <button type="button" aria-label="Next month" disabled={month >= monthIST()} onClick={() => setMonth(shiftMonth(month, 1))} className="h-11 w-11 rounded-xl border border-line-strong bg-card text-lg disabled:opacity-50">›</button>
        </div>
      </ReportHead>
      {loading && <Loading />}
      {err && <ErrorState what="the expense report" error={err} onRetry={() => q.refetch()} />}
      {ready && tot[2] === 0 && tot[1] === 0 && tot[0] === 0 && <EmptyState title="No expenses in these months" body="Add an expense on the Expenses page and it shows up here." />}
      {ready && tot.some((t) => t > 0) && (
        <>
          <RTiles>
            <RTile k={`Spent in ${MONTH(month)}`} v={formatPaise(tot[2])} note={`${change(tot[2], tot[1])} vs ${SHORT(months[1])}`} tone="bad" />
            {salesBefore[2]! > 0 ? <RTile k="Share of sales" v={pct(tot[2], salesBefore[2])} note="before GST" /> : null}
            {biggest && biggest.v[2] > 0 && <RTile k="Biggest kind" v={biggest.name} note={`${formatPaise(biggest.v[2])} (${pct(biggest.v[2], tot[2])})`} />}
            <RTile k="3-month average" v={formatPaise(Math.round((tot[0] + tot[1] + tot[2]) / 3))} note={`${SHORT(months[0])} to ${SHORT(months[2])}`} />
          </RTiles>
          <div className="flex flex-col gap-5">
            <RSection id="ek-h" title="Each kind, last 3 months">
              <div className="flex flex-wrap gap-4 text-[13px] font-semibold">{months.map((m, i) => <span key={m} className="flex items-center gap-1.5"><span aria-hidden className="h-2.5 w-2.5 rounded-sm" style={{ background: SHADES[i] }} />{MONTH(m).split(" ")[0]}</span>)}</div>
              <div className="flex flex-col gap-3">
                {cats.map((c) => (
                  <div key={c.id} className="grid grid-cols-[minmax(0,1fr)_2fr] items-center gap-3 text-sm">
                    <span className="truncate font-semibold">{c.name}</span>
                    <span className="flex flex-col gap-1">{c.v.map((v, i) => <span key={i} className="block h-2 rounded-full" style={{ width: `${Math.max(v ? 2 : 0, (v / maxV) * 100)}%`, background: SHADES[i] }} />)}</span>
                  </div>
                ))}
              </div>
            </RSection>
            <RSection id="en-h" title="The numbers">
              <DataTable label="Expenses by kind" min={560} rows={cats} rowKey={(c) => c.id} cols={[
                { header: "Kind", w: "minmax(0,1.6fr)", cell: (c) => c.name },
                ...months.map((m, i) => ({ header: SHORT(m), right: true, cell: (c: (typeof cats)[number]) => formatPaise(c.v[i]) })),
                { header: `${SHORT(month)} vs ${SHORT(months[1])}`, right: true, w: "130px", cell: (c) => change(c.v[2], c.v[1]) },
              ]} />
              <div className="grid grid-cols-[minmax(0,1.6fr)_1fr_1fr_1fr_130px] gap-2.5 px-2.5 text-[15px] font-bold"><span>All expenses</span>{tot.map((t, i) => <span key={i} className="text-right tabular-nums">{formatPaise(t)}</span>)}<span className="text-right">{change(tot[2], tot[1])}</span></div>
              <span className="text-[13px] text-muted">Add or fix an expense on the <Link href="/app/expenses" className="underline">Expenses page</Link>. Daily cash expenses also appear in <Link href="/app/daybook" className="underline">Day book</Link>.</span>
            </RSection>
            {salesBefore.some((v) => v > 0) && (
              <RSection id="es-h" title="Expenses as a share of sales">
                <DataTable label="Share of sales" min={480} rows={months.map((m, i) => ({ m, sales: salesBefore[i]!, exp: tot[i] }))} rowKey={(x) => x.m} cols={[
                  { header: "Month", cell: (x) => MONTH(x.m) }, { header: "Sales before GST", right: true, cell: (x) => formatPaise(x.sales) },
                  { header: "Expenses", right: true, cell: (x) => formatPaise(x.exp) },
                  { header: "Share", w: "minmax(0,1fr)", cell: (x) => <span className="flex items-center gap-2"><span className="h-2.5 flex-1 rounded-full bg-chip"><span className="block h-full rounded-full" style={{ width: `${Math.min(100, Math.round((x.exp / Math.max(1, x.sales)) * 100 / 30 * 100))}%`, background: x.m === month ? "#c2410c" : "#b3ab9e" }} /></span><b className="w-12 text-right tabular-nums">{pct(x.exp, x.sales)}</b></span> },
                ]} />
                {salesBefore[2]! > 0 && tot[2]! > 0 && <span className="text-[13px] text-muted">Roughly 1 rupee in every {Math.max(1, Math.round(salesBefore[2]! / tot[2]!))} you bill goes out as expense.</span>}
              </RSection>
            )}
          </div>
        </>
      )}
    </div>
  );
}
