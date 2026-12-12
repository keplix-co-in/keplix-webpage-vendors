"use client";
import { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { api, type ServiceDoc, type SizePrice } from "@/lib/api";
import { useCan, useMe } from "@/hooks/useMe";
import { fmtQty } from "@/lib/dates";
import { formatPaise, rupeesToPaise } from "@/lib/money";
import { Button, Crumb, ErrorNote, ErrorState, Field, Input, LinkButton, Loading, NoAccess, PageHeader, Select, Textarea, ViewOnly } from "@/components/ui";

const SIZES: SizePrice[] = [{ size: "Hatchback", cars: "Swift, Alto, i10", pricePaise: 0, hours: 0 }, { size: "Sedan", cars: "City, Verna, Ciaz", pricePaise: 0, hours: 0 }, { size: "SUV", cars: "Creta, Scorpio-N, Innova", pricePaise: 0, hours: 0 }, { size: "Bike / scooter", cars: "Activa, Splendor, Pulsar", pricePaise: 0, hours: 0 }];
type Draft = { name: string; groupName: string; description: string; sacCode: string; gstRate: string; prices: { size: string; cars: string; price: string; hours: string }[]; kit: { partId: string; qty: string }[]; showOnBooking: boolean; showOnEstimate: boolean; allowDiscount: boolean };
const toDraft = (s?: ServiceDoc): Draft => ({
  name: s?.name ?? "", groupName: s?.groupName ?? "", description: s?.description ?? "", sacCode: s?.sacCode ?? "9987", gstRate: String(s?.gstRate ?? 18),
  prices: (s?.prices?.length ? s.prices : SIZES).map((p) => ({ size: p.size, cars: p.cars, price: p.pricePaise ? String(p.pricePaise / 100) : "", hours: p.hours ? String(p.hours) : "" })),
  kit: (s?.kit ?? []).map((k) => ({ partId: k.partId, qty: String(k.qty) })), showOnBooking: s?.showOnBooking ?? true, showOnEstimate: s?.showOnEstimate ?? true, allowDiscount: s?.allowDiscount ?? true,
});

/**
 * Edit service board (ServiceEdit). Owner and Manager edit (stock.edit); Accountant views (jobs.prices or bills.view); Mechanic has no access.
 * New prices apply to estimates made from now on; open jobs keep their price. Parts kit rates are sell rates only (no buy price).
 */
export function ServiceEditor({ id }: { id: string | null }) {
  const can = useCan(); const me = useMe(); const router = useRouter(); const qc = useQueryClient();
  const ok = can(["jobs.prices", "bills.view"]); const edit = can("stock.edit");
  const doc = useQuery({ queryKey: ["service", id], queryFn: () => api.service(id!), enabled: ok && !!id });
  const parts = useQuery({ queryKey: ["parts", "all"], queryFn: () => api.parts({}), enabled: ok });
  const [draft, setDraft] = useState<Draft | null>(null); const [msg, setMsg] = useState("");
  const d = draft ?? (id && !doc.data ? null : toDraft(doc.data));
  const save = useMutation({
    mutationFn: () => api.saveService(id, {
      name: d!.name.trim(), groupName: d!.groupName.trim() || null, description: d!.description.trim() || null, sacCode: d!.sacCode.trim() || null, gstRate: Number(d!.gstRate),
      prices: d!.prices.filter((p) => p.price !== "").map((p) => ({ size: p.size, cars: p.cars, pricePaise: rupeesToPaise(p.price) ?? 0, hours: Number(p.hours || 0) })),
      kit: d!.kit.filter((k) => k.partId && Number(k.qty) > 0).map((k) => ({ partId: k.partId, qty: Number(k.qty) })), showOnBooking: d!.showOnBooking, showOnEstimate: d!.showOnEstimate, allowDiscount: d!.allowDiscount,
    }),
    onSuccess: (s) => { setMsg("Saved. New prices apply to estimates made from now on. Jobs already open keep their old price."); void qc.invalidateQueries({ queryKey: ["catalogue"] }); void qc.invalidateQueries({ queryKey: ["service", id] }); if (!id) router.replace(`/app/catalogue/services/${s.id}`); },
  });
  if (!ok) return <NoAccess need="See services" person={me.data?.user.name} role={me.data?.role.name} />;
  if (id && doc.isLoading) return <Loading />;
  if (id && doc.error) return <ErrorState what="the service" error={doc.error} onRetry={() => doc.refetch()} />;
  if (!d) return <Loading />;
  const set = (p: Partial<Draft>) => { setMsg(""); setDraft({ ...d, ...p }); };
  const hoursBad = (h: string) => h !== "" && !/^\d+(\.\d+)?$/.test(h);
  const bad = d.prices.some((p) => hoursBad(p.hours)) || !d.name.trim();
  const byId = new Map((parts.data ?? []).map((p) => [p.id, p]));
  const kitTotal = d.kit.reduce((s, k) => s + Math.round(Number(k.qty || 0) * (byId.get(k.partId)?.sellPaise ?? 0)), 0);
  const s = doc.data;
  return (
    <form className="flex flex-col gap-6" onSubmit={(e) => { e.preventDefault(); if (!bad && edit) save.mutate(); }}>
      <Crumb href="/app/catalogue" label="Services and parts" here={id ? `Edit service: ${s?.name ?? ""}` : "New service"} />
      <PageHeader title={id ? `Edit service: ${s?.name ?? ""}` : "New service"} subtitle="Set the labour price for each vehicle size and the parts that go in with it.">
        {!edit && <ViewOnly />}
        <LinkButton href="/app/catalogue" variant="ghost">Cancel</LinkButton>
        {edit && <Button type="submit" disabled={bad || save.isPending}>Save service</Button>}
      </PageHeader>
      {msg && <span role="status" className="text-sm font-semibold text-ok">{msg}</span>}<ErrorNote error={save.error} />
      <section className="flex flex-col gap-3.5 rounded-2xl border border-line bg-card p-[22px]">
        <h2 className="text-lg font-bold">Service details</h2>
        <Field label="Service name" hint="This is what the customer sees on the estimate and the booking link."><Input required readOnly={!edit} value={d.name} onChange={(e) => set({ name: e.target.value })} /></Field>
        <Field label="Group"><Input readOnly={!edit} value={d.groupName} onChange={(e) => set({ groupName: e.target.value })} placeholder="Maintenance" /></Field>
        <Field label="Short description"><Textarea rows={2} readOnly={!edit} maxLength={500} value={d.description} onChange={(e) => set({ description: e.target.value })} /></Field>
      </section>
      <section className="flex flex-col gap-3 rounded-2xl border border-line bg-card p-[22px]">
        <h2 className="text-lg font-bold">Labour price by vehicle size</h2>
        {d.prices.map((p, i) => (
          <div key={p.size} className="grid items-start gap-3 sm:grid-cols-[minmax(0,1.4fr)_160px_160px]">
            <span className="flex flex-col"><span className="font-semibold">{p.size}</span><span className="text-[13px] text-ink-2">{p.cars}</span></span>
            <Field label="Labour price (₹)"><Input inputMode="decimal" readOnly={!edit} value={p.price} onChange={(e) => set({ prices: d.prices.map((x, j) => (j === i ? { ...x, price: e.target.value } : x)) })} /></Field>
            <Field label="Labour hours" error={hoursBad(p.hours) ? "Type hours as a number, like 1 or 1.5." : null} hint={hoursBad(p.hours) ? undefined : "Hours of mechanic time."}><Input readOnly={!edit} invalid={hoursBad(p.hours)} value={p.hours} onChange={(e) => set({ prices: d.prices.map((x, j) => (j === i ? { ...x, hours: e.target.value } : x)) })} /></Field>
          </div>))}
        <span className="text-[13px] text-muted">Prices are before GST. Hours are only for mechanic workload and incentives, the customer never sees them.</span>
      </section>
      <section className="flex flex-col gap-3 rounded-2xl border border-line bg-card p-[22px]">
        <h2 className="text-lg font-bold">Parts kit that goes in with this service</h2>
        {d.kit.map((k, i) => { const p = byId.get(k.partId); return (
          <div key={i} className="grid items-end gap-3 sm:grid-cols-[minmax(0,2fr)_90px_90px_110px_110px_auto]">
            <Field label="Part"><Select disabled={!edit} value={k.partId} onChange={(e) => set({ kit: d.kit.map((x, j) => (j === i ? { ...x, partId: e.target.value } : x)) })}><option value="">Choose a part</option>{parts.data?.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</Select></Field>
            <Field label="Qty"><Input type="number" min="0" step="any" readOnly={!edit} value={k.qty} onChange={(e) => set({ kit: d.kit.map((x, j) => (j === i ? { ...x, qty: e.target.value } : x)) })} /></Field>
            <span className="pb-2 text-sm"><span className="block text-xs text-ink-2">In stock</span>{p ? fmtQty(p.onHand) : "—"}</span>
            <span className="pb-2 text-sm"><span className="block text-xs text-ink-2">Sell rate</span>{p ? formatPaise(p.sellPaise) : "—"}</span>
            <span className="pb-2 text-sm font-semibold"><span className="block text-xs font-normal text-ink-2">Amount</span>{p ? formatPaise(Math.round(Number(k.qty || 0) * p.sellPaise)) : "—"}</span>
            {edit && <Button variant="ghost" size="sm" onClick={() => set({ kit: d.kit.filter((_, j) => j !== i) })}>Remove</Button>}
          </div>); })}
        {edit && <div><Button variant="ghost" onClick={() => set({ kit: [...d.kit, { partId: "", qty: "1" }] })}>Add part to kit</Button></div>}
        <span className="flex justify-between border-t border-line-soft pt-2 font-bold"><span>Kit price</span><span>{formatPaise(kitTotal)}</span></span>
        <span className="text-[13px] text-muted">When this service goes on a job card, these parts are added and taken out of stock for you. Mechanics can swap a part on the job.</span>
      </section>
      <section className="flex flex-col gap-3.5 rounded-2xl border border-line bg-card p-[22px]">
        <h2 className="text-lg font-bold">Tax</h2>
        <div className="grid gap-3.5 sm:grid-cols-2">
          <Field label="SAC code" hint="Maintenance and repair service."><Input readOnly={!edit} value={d.sacCode} onChange={(e) => set({ sacCode: e.target.value })} /></Field>
          <Field label="GST %"><Input type="number" min="0" max="100" readOnly={!edit} value={d.gstRate} onChange={(e) => set({ gstRate: e.target.value })} /></Field>
        </div>
        <h2 className="pt-2 text-lg font-bold">Where it shows</h2>
        {([["showOnBooking", "Show on the online booking link"], ["showOnEstimate", "Show on the estimate picker"], ["allowDiscount", "Allow a discount on this service"]] as const).map(([k, l]) => (
          <label key={k} className="flex items-center gap-3"><input type="checkbox" className="size-5" disabled={!edit} checked={d[k]} onChange={(e) => set({ [k]: e.target.checked } as Partial<Draft>)} />{l}</label>))}
      </section>
      {s && <section className="rounded-2xl border border-line bg-card p-[22px]"><h2 className="text-lg font-bold">Used on jobs</h2><p className="text-sm text-ink-2">Added to {s.usedThisYear} jobs this year.{s.lastJob && <> Latest: <Link className="underline" href="/app/jobs/all">J-{s.lastJob.number}, {s.lastJob.complaint}</Link>.</>}</p></section>}
      <p className="text-[13px] text-muted">Owner and Manager edit services. Accountant can view. Mechanics cannot see prices, so they do not get this page.</p>
    </form>
  );
}
