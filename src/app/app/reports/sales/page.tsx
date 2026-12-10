"use client";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useRange } from "@/components/DateRange";
import { fmtDate } from "@/lib/dates";
import { Card, ErrorNote, Loading, Money, PageHeader } from "@/components/ui";

export default function SalesReport() {
  const { from, to, picker } = useRange();
  const q = useQuery({ queryKey: ["report", "sales", from, to], queryFn: () => api.salesReport({ from, to }) });
  const r = q.data;
  return (
    <>
      <PageHeader title="Sales report" />{picker}
      {q.isLoading && <Loading />}<ErrorNote error={q.error} />
      {r && (
        <>
          <div className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-4">
            {([["Billed", r.billedPaise], ["Collected", r.collectedPaise], ["Avg bill", r.avgBillPaise], ["Labour", r.labourPaise], ["Parts", r.partsPaise]] as const).map(([l, v]) => (
              <Card key={l}><div className="text-xs text-muted">{l}</div><Money paise={v} className="text-lg font-bold" /></Card>
            ))}
            <Card><div className="text-xs text-muted">Bills / jobs</div><div className="font-mono text-lg font-bold">{r.billCount} / {r.jobs}</div></Card>
          </div>
          <Card className="mb-4"><h2 className="mb-2 font-bold">By payment mode</h2>
            <ul className="text-sm">{r.byMode.map((m) => <li key={m.method} className="flex justify-between py-1"><span className="uppercase">{m.method}</span><Money paise={m.amountPaise} /></li>)}</ul></Card>
          <Card><h2 className="mb-2 font-bold">Per day</h2>
            <ul className="divide-y divide-line text-sm">{r.perDay.map((d) => <li key={d.date} className="flex flex-wrap gap-3 py-2"><span className="w-28">{fmtDate(d.date)}</span><span className="flex-1 text-muted">{d.bills} bills</span><Money paise={d.billedPaise} /><Money paise={d.collectedPaise} className="text-ok" /></li>)}</ul></Card>
        </>
      )}
    </>
  );
}
