"use client";
import { useT, tk } from "@/lib/i18n";
import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, type CatRow, type SizePrice } from "@/lib/api";
import { useCan, useMe } from "@/hooks/useMe";
import { formatPaise, rupeesToPaise } from "@/lib/money";
import { ErrorNote, Loading } from "@/components/ui";
import { FIELD_INPUT, FIELD_LABEL, FOOT_NOTE, NoAccess, Page, TitleBlock, btnClass } from "@/components/work";
import { CARD, Pill, ViewOnlyPill } from "@/components/stock/kit";

const TYPES = [tk("Service"), tk("Brakes"), tk("Tyres"), tk("AC"), tk("Electrical"), tk("Clutch")];
const fmtTime = (h?: number) => (!h ? "" : h < 1 ? `${Math.round(h * 60)} min` : `${h} ${h === 1 ? "hour" : "hours"}`);
/** "3 hours", "45 min", "1.5" (hours) -> hours. Blank or unreadable -> 0. */
function parseTime(t: string): number {
  const m = /^\s*(\d+(?:\.\d+)?)\s*(m|min|mins|minutes?)?/i.exec(t);
  return m ? Math.round((Number(m[1]) / (m[2] ? 60 : 1)) * 100) / 100 : 0;
}

/** Services & prices board (canvas page 8): the service list with a one-box edit panel. View: jobs.prices or bills.view. Add and edit: stock.edit. */
export default function Catalogue() {
  const tr = useT();
  const can = useCan(); const { data: me } = useMe(); const qc = useQueryClient();
  const allowed = can(["jobs.prices", "bills.view"]); const edit = can("stock.edit");
  const d = useQuery({ queryKey: ["catalogue"], queryFn: api.catalogue, enabled: allowed });
  const [cat, setCat] = useState("All"); // "Add service" links from elsewhere open the box straight away (?add=1). Nothing that depends on it shows until "me" has loaded.
  const [sel, setSel] = useState<string | "new" | null>(() => (typeof window !== "undefined" && new URLSearchParams(window.location.search).has("add") ? "new" : null));
  const nameRef = useRef<HTMLInputElement>(null);
  const [f, setF] = useState({ name: "", price: "", time: "", type: "Service" }); const [msg, setMsg] = useState("");
  const rows = d.data?.services ?? [];
  const types = [...new Set([...TYPES, ...rows.map((r) => r.groupName).filter((x): x is string => !!x)])];
  const open = (r: CatRow | null) => { setSel(r ? r.id : "new"); setMsg(""); setF(r ? { name: r.name, price: String(r.pricePaise / 100), time: fmtTime(r.hours), type: r.groupName ?? "Service" } : { name: "", price: "", time: "", type: "Service" }); };
  // on a phone the edit box sits under the list: bring it into view when a new service is started
  useEffect(() => { if (sel === "new") { nameRef.current?.scrollIntoView?.({ block: "center" }); nameRef.current?.focus(); } }, [sel, edit]);
  const save = useMutation({
    mutationFn: async () => {
      const pricePaise = rupeesToPaise(f.price) ?? 0; const hours = parseTime(f.time);
      if (sel === "new") return api.saveService(null, { name: f.name.trim(), groupName: f.type, gstRate: 18, prices: [{ size: "All cars", cars: "", pricePaise, hours }] });
      // keep the other vehicle sizes as they are; the box edits the first price
      const doc = await api.service(sel!);
      const prices: SizePrice[] = doc.prices.length ? doc.prices.map((p, i) => (i === 0 ? { ...p, pricePaise, hours } : p)) : [{ size: "All cars", cars: "", pricePaise, hours }];
      return api.saveService(sel, { name: f.name.trim(), groupName: f.type, prices });
    },
    onSuccess: async (s) => { setSel(s.id); setMsg(sel === "new" ? tk("Saved. It shows in the list.") : tk("Saved. New jobs use this price. Old bills stay as they were.")); await qc.invalidateQueries({ queryKey: ["catalogue"] }); void qc.invalidateQueries({ queryKey: ["service-names"] }); },
  });
  if (!allowed) return <Page><NoAccess need={tr("View services")} person={me?.user.name} role={me?.role.name} /></Page>;
  const shown = rows.filter((r) => cat === "All" || r.groupName === cat || (cat === "Service" && !r.groupName));
  const editing = sel !== null;
  const lock = !edit;
  return (
    <Page>
      <TitleBlock title={tr("Services & prices")} subtitle={tr("Your one list of services. Bookings, new jobs and estimates pick from it.")}>
        {lock && <ViewOnlyPill />}
        {edit && <button type="button" onClick={() => open(null)} className={btnClass("primary", "min-h-12 px-6 text-base")}>{tr("Add service")}</button>}
      </TitleBlock>
      <div className="flex flex-wrap items-start gap-5">
        <section aria-labelledby="sv-h" className={`${CARD} flex-[999_1_560px]`}>
          <div className="flex flex-wrap items-center gap-2"><h2 id="sv-h" className="m-0 mr-3 font-sans text-[17px] font-[650]">{tr("All services")}</h2>{["All", ...types].map((c) => <Pill key={c} on={c === cat} onClick={() => setCat(c)}>{tr(c)}</Pill>)}</div>
          {d.isLoading && <Loading />}<ErrorNote error={d.error} />
          <div className="overflow-x-auto"><div role="table" aria-label={tr("Services")} className="flex min-w-[520px] flex-col">
            <div role="row" className="grid gap-2.5 px-1 py-2 text-xs font-[650] uppercase tracking-[.06em] text-ink-2" style={{ gridTemplateColumns: "minmax(0,2fr) 110px 90px 90px" }}><span role="columnheader">{tr("Service")}</span><span role="columnheader" className="text-right">{tr("Price")}</span><span role="columnheader" className="text-right">{tr("Time")}</span><span role="columnheader"><span className="sr-only">{tr("Edit")}</span></span></div>
            {shown.map((r) => (
              <div role="row" key={r.id} className="grid items-center gap-2.5 border-t border-[#f0ece4] px-1 py-2.5 text-[15px]" style={{ gridTemplateColumns: "minmax(0,2fr) 110px 90px 90px", background: sel === r.id ? "#fff8f2" : "#ffffff" }}>
                <span role="cell" className="flex flex-col"><span className="font-semibold">{r.name}</span><span className="text-[13px] text-muted">{r.note ?? ""}</span></span>
                <span role="cell" className="text-right font-[650] tabular-nums">{formatPaise(r.pricePaise)}</span>
                <span role="cell" className="text-right text-ink-2">{!r.hours ? "" : r.hours < 1 ? tr("{a} min", { a: Math.round(r.hours * 60) }) : tr("{a} hour{b}", { a: r.hours, b: r.hours === 1 ? "" : "s" })}</span>
                <span role="cell" className="text-right"><button type="button" onClick={() => open(r)} className="min-h-10 cursor-pointer rounded-[10px] border border-line-strong bg-white px-3 text-sm font-semibold text-ink">{edit ? tr("Edit") : tr("Open")}</button></span>
              </div>))}
          </div></div>
          {d.isSuccess && shown.length === 0 && <span className="flex flex-wrap items-center gap-3 text-[15px] text-ink-2">{tr("No service here yet.")}{edit && <button type="button" onClick={() => open(null)} className={btnClass("secondary")}>{tr("Add your first service")}</button>}</span>}
        </section>
        <aside aria-labelledby="ed-h" className={`${CARD} flex-[1_1_320px]`}>
          <h2 id="ed-h" className="m-0 font-sans text-[17px] font-[650]">{sel === "new" ? tr("New service") : tr("Edit service")}</h2>
          <div className="flex flex-col gap-1.5"><label htmlFor="ed-n" className={FIELD_LABEL}>{tr("Service name")}</label><input id="ed-n" ref={nameRef} type="text" value={f.name} disabled={lock || !editing} onChange={(e) => setF({ ...f, name: e.target.value })} className={FIELD_INPUT} /></div>
          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5"><label htmlFor="ed-p" className={FIELD_LABEL}>{tr("Price (₹)")}</label><input id="ed-p" type="text" inputMode="decimal" value={f.price} disabled={lock || !editing} onChange={(e) => setF({ ...f, price: e.target.value })} className={FIELD_INPUT} /></div>
            <div className="flex flex-col gap-1.5"><label htmlFor="ed-t" className={FIELD_LABEL}>{tr("Time it takes")}</label><input id="ed-t" type="text" value={f.time} disabled={lock || !editing} onChange={(e) => setF({ ...f, time: e.target.value })} className={FIELD_INPUT} /></div>
          </div>
          <div className="flex flex-col gap-2"><span className={FIELD_LABEL}>{tr("Type")}</span><div className="flex flex-wrap gap-2">{types.map((c) => <Pill key={c} on={c === f.type} disabled={lock || !editing} onClick={() => setF({ ...f, type: c })}>{tr(c)}</Pill>)}</div></div>
          <span className="text-[13px] text-muted">{tr("GST 18% is added on the bill. Parts are priced on the Stock page.")}</span>
          <div className="flex flex-wrap items-center gap-2.5">
            <button type="button" disabled={lock || !editing || !f.name.trim() || !(rupeesToPaise(f.price) ?? 0) || save.isPending} onClick={() => { setMsg(""); save.mutate(); }} className={btnClass("primary")}>{tr("Save service")}</button>
            {msg && <span role="status" className="text-sm font-semibold text-[#135c32]">{tr(msg)}</span>}
          </div>
          <ErrorNote error={save.error} />
        </aside>
      </div>
      <p className={FOOT_NOTE}>{tr("Owner and Manager can change prices. Accountant can only look. Mechanics do not see this page.")}</p>
    </Page>
  );
}
