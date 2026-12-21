"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useT } from "@/lib/i18n";
import { msgOf } from "../kit";
import { Btn, Foot, Shell, TextField } from "./kit";

type Row = { id: number; name: string; price: string };
const blank = (id: number): Row => ({ id, name: "", price: "" });

/** Step 4, first screen: services and prices (can be skipped). */
export function ServicesStep({ back, done }: { back: () => void; done: () => void }) {
  const tr = useT();
  const [rows, setRows] = useState<Row[]>([blank(0), blank(1)]);
  const [added, setAdded] = useState<string[]>([]);
  const [busy, setBusy] = useState(false); const [err, setErr] = useState("");
  useEffect(() => { void Promise.resolve(api.catalogue()).then((c) => setAdded((x) => [...(c?.services.map((s) => s.name) ?? []), ...x])).catch(() => undefined); }, []);
  const set = (id: number, p: Partial<Row>) => setRows((r) => r.map((x) => (x.id === id ? { ...x, ...p } : x)));

  async function next() {
    setErr("");
    const filled = rows.filter((r) => r.name.trim() || r.price.trim());
    for (const r of filled) {
      if (!r.name.trim()) return setErr(tr("Enter the name of each service."));
      if (!/^\d{1,7}(\.\d{1,2})?$/.test(r.price.trim())) return setErr(tr("Enter the price of {a} in rupees.", { a: r.name.trim() }));
    }
    setBusy(true);
    try {
      for (const r of filled) {
        await api.saveService(null, { name: r.name.trim(), gstRate: 18, prices: [{ size: "All cars", cars: "", pricePaise: Math.round(Number(r.price) * 100), hours: 0 }] });
        // saved rows leave the form, so trying again after a failure cannot add them twice
        setRows((x) => x.filter((y) => y.id !== r.id)); setAdded((x) => [...x, r.name.trim()]);
      }
      done();
    } catch (e) { setErr(msgOf(e)); } finally { setBusy(false); }
  }

  return (
    <Shell title={tr("Your services")} note={tr("Add what you do and the price. You can skip this and add it later.")} headline={tr("Prices ready for every job.")}>
      {added.length > 0 && <p className="m-0 text-sm text-[#3b362f]">{tr("Already added: {a}", { a: added.join(", ") })}</p>}
      {rows.map((r) => (
        <div key={r.id} className="grid grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] gap-2.5">
          <TextField label={tr("Service name")} maxLength={120} value={r.name} onChange={(e) => set(r.id, { name: e.target.value })} />
          <TextField label={tr("Price (₹)")} inputMode="decimal" value={r.price} onChange={(e) => set(r.id, { price: e.target.value })} />
        </div>
      ))}
      <Btn plain onClick={() => setRows((r) => [...r, blank(Math.max(0, ...r.map((x) => x.id)) + 1)])}>{tr("Add another service")}</Btn>
      <Foot err={err} busy={busy} onBack={back} backLabel={tr("Back")} onNext={() => void next()} nextLabel={busy ? tr("Saving…") : tr("Save and continue")}
        extra={<Btn plain disabled={busy} onClick={done}>{tr("Skip")}</Btn>} />
    </Shell>
  );
}
