"use client";
import { useT, tk } from "@/lib/i18n";
import Link from "next/link";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useCan } from "@/hooks/useMe";
import { useLocked } from "@/hooks/useLocked";
import { formatPaise } from "@/lib/money";
import { PH_CHIP, PhChip, PhDenied, PhEmpty, PhSearch } from "./index";

/** Ph-Stock: search, All / Low or out, one card per part. Prices only for roles that see them. */
export function PhStock() {
  const tr = useT();
  const can = useCan(); const allowed = can("stock.view");
  const locked = useLocked("stock");
  const [q, setQ] = useState(""); const [low, setLow] = useState(false);
  const list = useQuery({ queryKey: ["parts", q, low], queryFn: () => api.parts({ q: q || undefined, low: low ? "1" : undefined }), enabled: allowed });
  const all = useQuery({ queryKey: ["parts", "", false], queryFn: () => api.parts({}), enabled: allowed });
  if (!allowed) return <PhDenied text={tr("Stock is not available to your role. Ask the owner if you need it. Roles are set in Staff and roles.")} />;
  const money = can("jobs.prices"); const mech = !can("stock.edit") && !money;
  const parts = list.data ?? []; const n = all.data ?? [];
  const lowN = n.filter((p) => p.low || p.onHand <= 0).length;
  const chip = (p: { low: boolean; onHand: number }): [string, keyof typeof PH_CHIP] => (p.onHand <= 0 ? [tk("Out"), "red"] : p.low ? [tk("Low"), "amber"] : [tk("In stock"), "green"]);
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1"><h1 className="m-0 font-heading text-[26px] font-bold leading-[1.15] tracking-[-0.025em]">{tr("Parts stock")}</h1><p className="m-0 text-sm text-ink-2">{mech ? tr("What is on the shelf. Ask if something is missing.") : tr("{a} parts. {b} low or out.", { a: n.length, b: lowN })}</p></div>
      <PhSearch label={tr("Search part, car or rack")} placeholder={tr("Search part, car or rack")} value={q} onChange={setQ} />
      <div className="flex gap-2"><button type="button" aria-pressed={!low} onClick={() => setLow(false)} className={`min-h-11 rounded-full border px-4 text-sm font-semibold ${!low ? "border-ink bg-ink text-paper" : "border-[#d4cec2] bg-white"}`}>{tr("All {a}", { a: n.length })}</button><button type="button" aria-pressed={low} onClick={() => setLow(true)} className={`min-h-11 rounded-full border px-4 text-sm font-semibold ${low ? "border-ink bg-ink text-paper" : "border-[#d4cec2] bg-white"}`}>{tr("Low or out {a}", { a: lowN })}</button></div>
      <section className="flex flex-col gap-2.5">{parts.map((p) => { const [t, tone] = chip(p); return (
        <div key={p.id} className="flex flex-col gap-2 rounded-2xl border border-line bg-white p-3.5">
          <div className="flex items-start justify-between gap-2"><span className="flex min-w-0 flex-col"><span className="text-[15px] font-[650]">{p.name}</span><span className="text-[13px] text-ink-2">{[p.brand, p.partNo].filter(Boolean).join(" · ")}</span></span><span className="flex flex-none flex-col items-end gap-1"><PhChip tone={tone}>{t}</PhChip><span className="text-[15px] font-bold tabular-nums">{p.onHand} {p.unit}</span></span></div>
          {money && <div className="flex justify-between text-[13px] text-ink-2"><span>{p.rack ? tr("Rack {a} · ", { a: p.rack }) : ""}{tr("reorder at")} {p.reorderLevel}</span><span>{tr("Sell")} {formatPaise(p.sellPaise)}{p.buyPaise !== undefined ? tr(" · Buy {a}", { a: formatPaise(p.buyPaise) }) : ""}</span></div>}
        </div>); })}
        {list.isSuccess && parts.length === 0 && <PhEmpty>{tr("No parts match.")}</PhEmpty>}</section>
      {can("stock.edit") && !locked && <Link href="/app/purchases" className="inline-flex min-h-12 items-center justify-center rounded-xl bg-accent text-[15px] font-semibold text-white no-underline">{tr("Stock in: parts came")}</Link>}
      {!mech && <Link href="/app/parts?desk=1" className="text-center text-sm font-semibold text-ink">{tr("Open stock on desk")}</Link>}
      {mech && <span className="text-[13px] text-ink-2">{tr("You see what is on the shelf. Prices are for the office.")}</span>}
    </div>
  );
}
