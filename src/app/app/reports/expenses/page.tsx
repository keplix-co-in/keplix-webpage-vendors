"use client";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useRange } from "@/components/DateRange";
import { Card, Empty, ErrorNote, Loading, Money, PageHeader } from "@/components/ui";

export default function ExpenseReport() {
  const { from, to, picker } = useRange();
  const q = useQuery({ queryKey: ["report", "expenses", from, to], queryFn: () => api.expenseReport({ from, to }) });
  const r = q.data;
  return (
    <>
      <PageHeader title="Expense report" />{picker}
      {q.isLoading && <Loading />}<ErrorNote error={q.error} />
      {r && (
        <>
          <Card className="mb-4"><div className="text-xs text-muted">Total spend</div><Money paise={r.totalPaise} className="text-xl font-bold" /></Card>
          {r.categories.length === 0 && <Empty>No expenses in this range.</Empty>}
          <ul className="divide-y divide-line rounded-2xl border border-line bg-card text-sm">
            {r.categories.map((c) => <li key={c.categoryId} className="flex gap-3 p-3"><span className="flex-1">{c.name}</span><span className="text-muted">{c.count}×</span><Money paise={c.amountPaise} /></li>)}
          </ul>
        </>
      )}
    </>
  );
}
