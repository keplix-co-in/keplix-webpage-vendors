"use client";
import { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, type CatRow, type LabourRate } from "@/lib/api";
import { useCan, useMe } from "@/hooks/useMe";
import { formatPaise, rupeesToPaise } from "@/lib/money";
import { Button, DataTable, EmptyState, ErrorNote, ErrorState, Input, LinkButton, Loading, NoAccess, PageHeader, ViewOnly } from "@/components/ui";

type Tab = "Services" | "Parts" | "Packages";
const TYPE = { Services: ["Labour", "bg-[#dde8fd] text-[#1d3f99]"], Parts: ["Part", "bg-[#fdf0c8] text-[#7a4b05]"], Packages: ["Package", "bg-[#d8f3e1] text-[#135c32]"] } as const;
const DEFAULT_RATES: LabourRate[] = [{ size: "Hatchback", cars: "Swift, Alto, i10, Activa", ratePaise: 45000 }, { size: "Sedan", cars: "City, Verna, Ciaz", ratePaise: 55000 }, { size: "SUV", cars: "Creta, Scorpio-N, Innova", ratePaise: 70000 }];

/** Services and parts board: the price list. View: jobs.prices or bills.view. Edit, labour rates: stock.edit. Mechanics have no access. */
export default function Catalogue() {
  const can = useCan(); const me = useMe(); const qc = useQueryClient();
  const ok = can(["jobs.prices", "bills.view"]); const edit = can("stock.edit");
  const [tab, setTab] = useState<Tab>("Services"); const [q, setQ] = useState(""); const [rates, setRates] = useState<Record<string, string>>({}); const [msg, setMsg] = useState("");
  const d = useQuery({ queryKey: ["catalogue"], queryFn: api.catalogue, enabled: ok });
  const saved = d.data?.labourRates?.length ? d.data.labourRates : DEFAULT_RATES;
  const save = useMutation({
    mutationFn: (applyToAll: boolean) => api.saveLabourRates(saved.map((r) => ({ ...r, ratePaise: rates[r.size] !== undefined ? rupeesToPaise(rates[r.size]) ?? r.ratePaise : r.ratePaise })), applyToAll),
    onSuccess: (r, all) => { setMsg(all ? `Rates saved and applied to ${r.updated} services.` : "Labour rates saved."); void qc.invalidateQueries({ queryKey: ["catalogue"] }); },
  });
  if (!ok) return <NoAccess need="See the price list" person={me.data?.user.name} role={me.data?.role.name} />;
  const rows: CatRow[] = ((tab === "Services" ? d.data?.services : tab === "Parts" ? d.data?.parts : d.data?.packages) ?? []).filter((r) => r.name.toLowerCase().includes(q.trim().toLowerCase()));
  const href = (r: CatRow) => (tab === "Services" ? `/app/catalogue/services/${r.id}` : tab === "Parts" ? `/app/parts/${r.id}` : `/app/packages/${r.id}`);
  const add = tab === "Services" ? "/app/catalogue/services/new" : tab === "Parts" ? "/app/parts/new" : "/app/packages";
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Services and parts" subtitle="Your price list. Job cards and bills pick items from here, so prices stay the same every time.">
        {!edit && <ViewOnly />}
        {edit && <LinkButton href={add}>Add item</LinkButton>}
      </PageHeader>
      <div className="flex flex-wrap items-center gap-3">
        <div role="group" aria-label="Type" className="inline-flex gap-1 rounded-full bg-sunken p-1">{(["Services", "Parts", "Packages"] as Tab[]).map((t) => <button key={t} type="button" aria-pressed={tab === t} onClick={() => setTab(t)} className={`min-h-10 rounded-full px-4 text-sm font-[650] ${tab === t ? "bg-ink text-[#faf8f4]" : "text-ink"}`}>{t}</button>)}</div>
        <div className="min-w-[200px] flex-1"><Input type="search" aria-label="Search items" placeholder="Search items" value={q} onChange={(e) => setQ(e.target.value)} /></div>
      </div>
      {d.isLoading && <Loading />}
      {d.error && <ErrorState what="the price list" error={d.error} onRetry={() => d.refetch()} />}
      {d.data && rows.length === 0 && <EmptyState title={q ? "No items match your search" : `No ${tab.toLowerCase()} yet`} body={q ? "Try a shorter name." : "Add the items you sell so prices stay the same every time."} />}
      {rows.length > 0 && (
        <section className="rounded-2xl border border-line bg-card p-[18px]">
          <DataTable label={tab} min={720} rows={rows} rowKey={(r) => r.id} cols={[
            { header: "Name", w: "minmax(0,2fr)", cell: (r) => <span className="flex flex-col"><Link href={href(r)} className="font-semibold underline">{r.name}</Link>{r.note && <span className="text-xs text-muted">{r.note}</span>}</span> },
            { header: "Type", w: "100px", cell: () => <span className={`rounded-full px-2.5 py-[3px] text-xs font-[650] ${TYPE[tab][1]}`}>{TYPE[tab][0]}</span> },
            { header: "HSN / SAC", w: "110px", cell: (r) => r.code ?? "—" },
            { header: "Price", w: "100px", right: true, cell: (r) => formatPaise(r.pricePaise) },
            { header: "GST", w: "60px", right: true, cell: (r) => `${r.gstRate}%` },
            { header: "Used this month", w: "120px", right: true, cell: (r) => r.used },
          ]} />
        </section>
      )}
      <section className="flex flex-col gap-3 rounded-2xl border border-line bg-card p-[22px]">
        <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-lg font-bold">Labour rate by car size</h2><p className="text-sm text-ink-2">Set once. New labour items start from the rate of the car on the job.</p></div>
          {edit && <Button variant="ghost" disabled={save.isPending} onClick={() => save.mutate(true)}>Apply to all labour items</Button>}</div>
        <div className="grid gap-3 sm:grid-cols-3">
          {saved.map((r) => (
            <div key={r.size} className="flex flex-col gap-1 rounded-xl border border-line p-3.5"><span className="font-bold">{r.size}</span><span className="text-[13px] text-ink-2">{r.cars}</span>
              <span className="flex items-center gap-2"><span>₹</span><Input aria-label={`${r.size} rate per hour`} readOnly={!edit} inputMode="decimal" value={rates[r.size] ?? String(r.ratePaise / 100)} onChange={(e) => setRates({ ...rates, [r.size]: e.target.value })} className="max-w-28" /><span className="text-sm text-ink-2">/ hour</span></span></div>))}
        </div>
        {edit && <div><Button disabled={save.isPending} onClick={() => save.mutate(false)}>Save rates</Button></div>}
        {msg && <span role="status" className="text-sm font-semibold text-ok">{msg}</span>}<ErrorNote error={save.error} />
      </section>
    </div>
  );
}
