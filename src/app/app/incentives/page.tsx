"use client";
import { useT } from "@/lib/i18n";
import { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { team2, monthName, type IncRow } from "@/lib/team2";
import { useCan, useMe } from "@/hooks/useMe";
import { useLocked } from "@/hooks/useLocked";
import { monthIST } from "@/lib/dates";
import { formatPaise } from "@/lib/money";
import { Button, DataTable, ErrorNote, ErrorState, Field, Input, Loading, NoAccess, PageHeader, ViewOnly } from "@/components/ui";

const SEC = "flex flex-col gap-3.5 rounded-2xl border border-line bg-card p-[22px]";

/** Incentives board: two rules the owner sets, and what each mechanic earned from them this month. */
export default function Incentives() {
  const tr = useT();
  const me = useMe(); const can = useCan(); const qc = useQueryClient();
  const locked = useLocked("payroll");
  const month = monthIST();
  const owner = me.data?.role.key === "owner";
  const allowed = owner || (can("money.view") && can("reports.view"));
  const q = useQuery({ queryKey: ["incentives", month], queryFn: () => team2.incentives(month), enabled: !!allowed });
  const [edit, setEdit] = useState<{ perJob?: string; share?: string; target?: string }>({});
  const save = useMutation({ mutationFn: () => team2.saveRules({ perJobPaise: Math.round(Number(perJob || 0) * 100), sharePct: Number(share || 0), targetPaise: Math.round(Number(target || 0) * 100) }), onSuccess: () => { setEdit({}); void qc.invalidateQueries({ queryKey: ["incentives"] }); } });
  if (me.isLoading) return <Loading />;
  if (!allowed) return <NoAccess need={tr("View incentives")} person={me.data?.user.name} role={me.data?.role.name} />;
  if (q.isLoading) return <Loading />;
  if (q.error || !q.data) return <ErrorState what="incentives" error={q.error} onRetry={() => q.refetch()} />;
  const r = q.data.rules;
  const perJob = edit.perJob ?? String(r.perJobPaise / 100), share = edit.share ?? String(r.sharePct), target = edit.target ?? String(r.targetPaise / 100);
  const dirty = Object.keys(edit).length > 0;
  const first = q.data.rows[0];
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={tr("Incentives")} subtitle={tr("Extra pay for good work, worked out from jobs done. The rules are yours to change.")}>
        <Link href="/app/payroll" className="text-sm font-semibold underline">{tr("Go to salary sheet")}</Link>
      </PageHeader>
      {!owner && <ViewOnly />}
      <div className="flex flex-wrap items-start gap-5">
        <section aria-labelledby="ir-h" className={`${SEC} min-w-0 flex-[1_1_340px]`}>
          <h2 id="ir-h" className="font-sans text-[17px] font-[650]">{tr("Incentive rules")}</h2>
          <Field label={tr("Rule 1: per job done")} hint={tr("Counted after Handover for a full job, or after Generate bill & close for a Quick job. A comeback job pays nothing.")}><div className="flex items-center gap-2"><span>₹</span><Input inputMode="decimal" value={perJob} disabled={!owner || locked} onChange={(e) => setEdit({ ...edit, perJob: e.target.value.replace(/[^\d.]/g, "") })} /><span className="whitespace-nowrap text-sm">{tr("for every job delivered")}</span></div></Field>
          <Field label={tr("Rule 2: share of labour above target")} hint={tr("Labour means the labour lines billed on that mechanic's jobs, before GST. Parts are not counted.")}>
            <div className="flex flex-wrap items-center gap-2"><span>{tr("Pay")}</span><Input className="!w-20" inputMode="decimal" value={share} disabled={!owner || locked} onChange={(e) => setEdit({ ...edit, share: e.target.value.replace(/[^\d.]/g, "") })} /><span>{tr("% of labour above")}</span><span>₹</span><Input className="!w-32" inputMode="decimal" value={target} disabled={!owner || locked} onChange={(e) => setEdit({ ...edit, target: e.target.value.replace(/[^\d.]/g, "") })} /><span className="text-sm">{tr("Monthly labour target a month")}</span></div>
          </Field>
          <span className="text-[13px] text-muted">{tr("Mechanics see their own incentive in rupees on their phone, but never job prices, bill amounts or what the customer paid. Changing a rule is written to the audit log.")}</span>
          {save.error && <ErrorNote error={save.error} />}
          {owner && !locked && <Button disabled={!dirty || save.isPending} onClick={() => save.mutate()}>{save.isSuccess && !dirty ? tr("Rules saved and logged") : tr("Save rules")}</Button>}
        </section>
        <section aria-labelledby="ie-h" className={`${SEC} min-w-0 flex-[1_1_520px]`}>
          <div className="flex flex-wrap items-baseline justify-between gap-2"><h2 id="ie-h" className="font-sans text-[17px] font-[650]">{tr("Earned in {a}", { a: monthName(month) })}</h2><span className="text-[13px] text-muted">{tr("Goes into the salary sheet")}</span></div>
          <DataTable<IncRow> label={tr("Incentives earned")} min={560} rows={q.data.rows} rowKey={(x) => x.membershipId} empty={tr("No mechanics yet.")}
            cols={[
              { header: "Mechanic", w: "minmax(0,1.4fr)", cell: (x) => x.name },
              { header: "Jobs", right: true, w: "60px", cell: (x) => x.jobs },
              { header: "Labour billed", right: true, w: "110px", cell: (x) => formatPaise(x.labourPaise) },
              { header: "Above target", right: true, w: "100px", cell: (x) => (x.above ? formatPaise(x.above) : "-") },
              { header: "Rule 1", right: true, w: "90px", cell: (x) => formatPaise(x.r1) },
              { header: "Rule 2", right: true, w: "90px", cell: (x) => (x.r2 ? formatPaise(x.r2) : "-") },
              { header: "Total", right: true, w: "100px", cell: (x) => <b>{formatPaise(x.total)}</b> },
            ]} />
          <div className="flex justify-between border-t border-line-soft pt-2.5 text-[15px] font-bold"><span>{tr("All mechanics · {a} jobs", { a: q.data.totals.jobs })}</span><span className="tabular-nums">{formatPaise(q.data.totals.totalPaise)}</span></div>
          {first && <span className="text-[13px] text-muted">{tr("Example,")} {first.name}: {first.jobs} {tr("jobs ×")} {formatPaise(r.perJobPaise)} = {formatPaise(first.r1)}{tr(", plus")} {r.sharePct}{tr("% of (")}{formatPaise(first.labourPaise)} − {formatPaise(r.targetPaise)}) = {formatPaise(first.r2)}{tr(", total")} {formatPaise(first.total)}{tr(". Change a rule on the left and the table updates after you save.")}</span>}
        </section>
      </div>
      <p className="text-[13px] text-muted">{tr("Owner can edit rules and see every figure. Accountant sees the earned table and pays it through Payroll, but cannot change rules. Manager and Mechanic do not see this page.")}</p>
    </div>
  );
}
