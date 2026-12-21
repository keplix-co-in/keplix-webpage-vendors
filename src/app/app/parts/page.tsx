"use client";
import { useT, tk } from "@/lib/i18n";
import { useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { api, type Part } from "@/lib/api";
import { useCan, useMe } from "@/hooks/useMe";
import { useLocked } from "@/hooks/useLocked";
import { fmtQty } from "@/lib/dates";
import { formatPaise } from "@/lib/money";
import { ErrorNote, Loading } from "@/components/ui";
import { PhoneSplit } from "@/components/phone";
import { PhStock } from "@/components/phone/PhStock";
import { FIELD_INPUT, FOOT_NOTE, NoAccess, Page, TILE_GRID, Tile, TitleBlock, btnClass } from "@/components/work";
import { CARD, Pill, ViewOnlyPill } from "@/components/stock/kit";

const isLow = (p: Part) => p.onHand <= p.reorderLevel;

/** Stock board (canvas page 8): tiles, search with a Low stock chip, the part table. Buy price and stock value only with stock.costs. */
function Stock() {
  const tr = useT();
  const can = useCan(); const { data: me } = useMe();
  const locked = useLocked("stock");
  const [q, setQ] = useState(""); const [cat, setCat] = useState("All");
  // GET /parts needs stock.view, so the menu rule (edit or costs) is not enough on its own
  const allowed = can("stock.view") && can(["stock.edit", "stock.costs"]); const canBuy = can("stock.costs");
  const list = useQuery({ queryKey: ["parts", "all"], queryFn: () => api.parts({}), enabled: allowed });
  if (!allowed) return <Page><NoAccess need={tr("View stock")} person={me?.user.name} role={me?.role.name} /></Page>;
  const parts = list.data ?? [];
  const cats = [tk("All"), tk("Low stock"), ...[...new Set(parts.map((p) => p.category ?? "Other"))].sort()]; // values stay English; translated on the pill
  const needle = q.trim().toLowerCase();
  const shown = parts.filter((p) => (cat === "All" || (cat === "Low stock" ? isLow(p) : (p.category ?? "Other") === cat)) && (!needle || `${p.name} ${p.partNo ?? ""}`.toLowerCase().includes(needle)));
  const lowCount = parts.filter(isLow).length;
  const value = parts.reduce((s, p) => s + Math.max(p.onHand, 0) * (p.buyPaise ?? 0), 0);
  const grid = canBuy ? "minmax(0,2.2fr) 150px 90px 60px 100px 100px" : "minmax(0,2.2fr) 150px 90px 60px 100px";
  const head = "py-2 px-1 text-xs font-[650] uppercase tracking-[.06em] text-ink-2";
  return (
    <Page>
      <TitleBlock title={tr("Stock")} subtitle={tr("Your parts, how many are left, and what they are worth.")}>
        {!can("stock.edit") && !locked && <ViewOnlyPill />}
        {can("stock.edit") && !locked && <Link href="/app/parts/new" className={btnClass("secondary")}>{tr("Add part")}</Link>}
        {can("purchases.manage") && !locked && <Link href="/app/purchases/new" className={btnClass("primary")}>{tr("Buy parts")}</Link>}
      </TitleBlock>
      <div className={TILE_GRID}>
        <Tile label={tr("Parts")} value={String(parts.length)} note={tr("Different parts on the shelf")} />
        {canBuy && <Tile label={tr("Stock value")} value={formatPaise(value)} note={tr("Count times buy price")} />}
        <Tile label={tr("Low stock")} value={String(lowCount)} note={tr("At or below the minimum. Tap the Low stock chip.")} color={lowCount ? "#b42318" : "#135c32"} />
      </div>
      <section aria-label={tr("Find parts")} className={CARD}>
        <div className="flex flex-wrap items-center gap-3">
          <input type="text" aria-label={tr("Search parts")} placeholder={tr("Search a part or part number")} value={q} onChange={(e) => setQ(e.target.value)} className={`${FIELD_INPUT} max-w-[360px]`} />
          <div className="flex flex-wrap gap-2">{cats.map((c) => <Pill key={c} on={c === cat} onClick={() => setCat(c)}>{tr(c)}</Pill>)}</div>
          <span className="text-sm text-ink-2">{tr("{a} of {b} parts", { a: shown.length, b: parts.length })}</span>
        </div>
        {list.isLoading && <Loading />}<ErrorNote error={list.error} />
        <div className="overflow-x-auto"><div role="table" aria-label={tr("Stock")} className="flex min-w-[820px] flex-col">
          <div role="row" className="grid gap-2.5" style={{ gridTemplateColumns: grid }}>
            <span role="columnheader" className={head}>{tr("Part")}</span><span role="columnheader" className={head}>{tr("Part no")}</span><span role="columnheader" className={`${head} text-right`}>{tr("In stock")}</span><span role="columnheader" className={`${head} text-right`}>{tr("Min")}</span>
            {canBuy && <span role="columnheader" className={`${head} text-right`}>{tr("Buy price")}</span>}<span role="columnheader" className={`${head} text-right`}>{tr("Sell price")}</span>
          </div>
          {shown.map((p) => { const low = isLow(p); return (
            <Link key={p.id} role="row" href={`/app/parts/${p.id}`} className="grid items-center gap-2.5 border-t border-[#f0ece4] px-1 py-3 text-[15px] text-ink no-underline" style={{ gridTemplateColumns: grid }}>
              <span role="cell" className="font-semibold">{p.name}</span>
              <span role="cell" className="font-mono text-[13px] text-muted">{p.partNo ?? ""}</span>
              <span role="cell" className="flex flex-col items-end gap-[3px] tabular-nums"><span className="font-[650]" style={{ color: low ? "#b42318" : "#17140f" }}>{fmtQty(p.onHand)}</span>
                {low && <span className="rounded-full px-2 py-px text-xs font-[650]" style={p.onHand <= 0 ? { background: "#fde0dc", color: "#9b1c1c" } : { background: "#fdf0c8", color: "#7a4b05" }}>{p.onHand <= 0 ? tr("Out of stock") : tr("Low")}</span>}</span>
              <span role="cell" className="text-right tabular-nums text-ink-2">{fmtQty(p.reorderLevel)}</span>
              {canBuy && <span role="cell" className="text-right tabular-nums">{formatPaise(p.buyPaise)}</span>}
              <span role="cell" className="text-right font-semibold tabular-nums">{formatPaise(p.sellPaise)}</span>
            </Link>); })}
        </div></div>
        {list.isSuccess && shown.length === 0 && <span className="px-1 py-3 text-[15px] text-ink-2">{tr("No part matches. Try another word, or add the part.")}</span>}
      </section>
      <p className={FOOT_NOTE}>{tr("Tap a part to see it, change it, fix its count or print its label. Owner and Accountant see buy prices and stock value. Managers see parts and counts only.")}</p>
    </Page>
  );
}
export default function Parts() { return <PhoneSplit phone={<PhStock />}><Stock /></PhoneSplit>; }
