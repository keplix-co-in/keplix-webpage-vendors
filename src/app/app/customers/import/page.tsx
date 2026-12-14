"use client";
import Link from "next/link";
import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiE, type ConsentBasis, type ImportResult } from "@/lib/groupE";
import { useCan, useMe } from "@/hooks/useMe";
import { ErrorNote } from "@/components/ui";
import { Btn, NoAccess, Page, TABLE_HEAD, TABLE_ROW, Tile, TILE_GRID, TitleBlock } from "@/components/work";
import { Back, Card, Note, Pill } from "@/components/work/crm";

const FIELDS = [["name", "Name"], ["phone", "Phone"], ["plate", "Number plate"], ["car", "Make and model"], ["", "Do not import"]] as const;
const GUESS: Record<string, string> = { name: "name", party: "name", phone: "phone", mobile: "phone", plate: "plate", vehicle: "plate", reg: "plate", car: "car", model: "car" };

function csv(text: string) {
  const rows: string[][] = []; let cur: string[] = []; let f = ""; let q = false;
  for (let i = 0; i < text.length; i++) { const c = text[i]!; if (q) { if (c === '"' && text[i + 1] === '"') { f += '"'; i++; } else if (c === '"') q = false; else f += c; } else if (c === '"') q = true; else if (c === ",") { cur.push(f); f = ""; } else if (c === "\n" || c === "\r") { if (c === "\r" && text[i + 1] === "\n") i++; cur.push(f); f = ""; if (cur.some((x) => x.trim())) rows.push(cur); cur = []; } else f += c; }
  cur.push(f); if (cur.some((x) => x.trim())) rows.push(cur);
  return rows;
}

/** Import customers in four steps: file, match columns, check, done. CSV only; save an Excel sheet as CSV first. Nothing is saved before the check. */
export default function ImportPage() {
  const can = useCan(); const { data: me } = useMe(); const qc = useQueryClient();
  const [step, setStep] = useState(1); const [file, setFile] = useState(""); const [table, setTable] = useState<string[][]>([]); const [map, setMap] = useState<string[]>([]); const [res, setRes] = useState<ImportResult | null>(null); const [basis, setBasis] = useState<ConsentBasis | "">("");
  const rows = () => table.slice(1).map((r) => { const o: Record<string, string> = {}; map.forEach((k, i) => { if (k) o[k] = r[i] ?? ""; }); return { name: o.name ?? "", phone: o.phone ?? "", plate: o.plate, car: o.car }; });
  const run = useMutation({ mutationFn: (dry: boolean) => apiE.importCustomers(rows(), dry, dry ? undefined : (basis || undefined)), onSuccess: (r) => { setRes(r); setStep(r.dryRun ? 3 : 4); if (!r.dryRun) void qc.invalidateQueries({ queryKey: ["customers"] }); } });
  if (!can("roles.manage")) return <Page><NoAccess need="Import customers" role={me?.role.name} person={me?.user.name} /></Page>;
  const labels = ["Choose file", "Match columns", "Check", "Done"];
  return (
    <Page>
      <Back href="/app/customers">Customers</Back>
      <TitleBlock title="Import customers" subtitle="Bring your customer list from an Excel or CSV file in four steps. Start with our sample file if you are not sure. We show you everything before it is saved." />
      <ol className="m-0 flex list-none flex-wrap gap-2 p-0">{labels.map((l, i) => <li key={l} className={`flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm font-semibold ${step === i + 1 ? "border-ink bg-ink text-paper" : "border-line-strong bg-white text-ink-2"}`}><span>{step > i + 1 ? "✓" : i + 1}</span>{l}</li>)}</ol>
      <ErrorNote error={run.error} />
      {step === 1 && (
        <Card title="Where is your list">
          <span className="text-sm text-ink-2">Step 1 of 4. Pick one. You can run an import many times.</span>
          <div className="flex flex-col gap-0.5 rounded-xl border border-line p-3"><span className="font-semibold">Vyapar or Khatabook</span><span className="text-sm text-ink-2">Export your party list as Excel from that app, save it as CSV, then upload the file here. A sheet needs a Name column and a Phone column. Plate and car are a bonus. Up to 5,000 rows.</span></div>
          <div className="flex flex-col gap-1.5 rounded-xl bg-[#f2efe8] p-3 text-sm"><span className="font-semibold">What the sample file looks like</span><span className="font-mono text-[13px]">Name, Phone, Plate, Car<br />Rakesh Taneja, 98710 33021, HR 26 CK 1188, Swift</span><span className="text-[13px] text-muted">One row per customer. Sample names only.</span></div>
          <input type="file" accept=".csv,text/csv" aria-label="Choose the CSV file" className="text-sm" onChange={async (e) => { const f = e.target.files?.[0]; if (!f) return; const t = csv(await f.text()); setFile(f.name); setTable(t); setMap((t[0] ?? []).map((h) => { const k = Object.keys(GUESS).find((g) => h.toLowerCase().includes(g)); return k ? GUESS[k]! : ""; })); setStep(2); }} />
          <span className="text-[13px] text-muted">Nothing is saved until you check the preview. Customers are added as not yet agreed to offers.</span>
        </Card>
      )}
      {step === 2 && (
        <Card title="Match your columns">
          <span className="text-sm text-ink-2">Step 2 of 4. File: {file} · {Math.max(0, table.length - 1)} rows.</span>
          {(table[0] ?? []).map((h, i) => <div key={i} className="flex flex-wrap items-center gap-3 border-t border-[#f0ece4] pt-2 text-sm"><span className="w-40 font-semibold">{h}</span><span className="text-ink-2">goes into</span><select aria-label={`${h} goes into`} value={map[i] ?? ""} onChange={(e) => setMap(map.map((m, j) => (j === i ? e.target.value : m)))} className="h-10 rounded-lg border border-line-strong bg-white px-2">{FIELDS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select><span className="text-[13px] text-muted">{table.slice(1, 4).map((r) => r[i]).filter(Boolean).join(", ")}</span></div>)}
          {!(map.includes("name") && map.includes("phone")) && <Note tone="warn">Pick a column for Name and one for Phone to go on.</Note>}
          <div className="flex gap-3"><Btn kind="secondary" onClick={() => setStep(1)}>Back</Btn><Btn disabled={run.isPending || !(map.includes("name") && map.includes("phone"))} onClick={() => run.mutate(true)}>Check the data</Btn></div>
        </Card>
      )}
      {step === 3 && res && (
        <Card title="Check before adding">
          <span className="text-sm text-ink-2">Step 3 of 4. Nothing is saved yet.</span>
          <div className={TILE_GRID}><Tile label="Rows in file" value={res.summary.total} /><Tile label="Ready to add" value={res.summary.ok} color="#135c32" /><Tile label="Already here (duplicates)" value={res.summary.duplicate} color="#7a4b05" /><Tile label="Need a fix" value={res.summary.invalid} color="#b42318" /></div>
          <div role="table" aria-label="Preview" className="max-h-80 overflow-auto"><div className="min-w-[640px]"><div role="row" className={`${TABLE_HEAD} grid-cols-[1.2fr_130px_130px_1fr_110px]`}>{["Name", "Phone", "Plate", "Car", "Status"].map((h) => <span role="columnheader" key={h}>{h}</span>)}</div>
            {res.preview.slice(0, 100).map((p) => <div role="row" key={p.row} className={`${TABLE_ROW} grid-cols-[1.2fr_130px_130px_1fr_110px]`}><span role="cell">{p.name || "-"}</span><span role="cell">{p.phone}</span><span role="cell">{p.plate}</span><span role="cell">{p.car}</span><span role="cell" className="flex flex-col gap-0.5"><span><Pill tone={p.status === "ok" ? "green" : p.status === "duplicate" ? "amber" : "red"}>{p.status === "ok" ? "Ready" : p.status === "duplicate" ? "Duplicate" : "Fix"}</Pill></span>{p.reason && <span className="text-xs text-muted">{p.reason}</span>}</span></div>)}</div></div>
          <label className="flex flex-col gap-1 text-sm font-semibold">Why may you keep these customers&apos; details?
            <select value={basis} onChange={(e) => setBasis(e.target.value as ConsentBasis | "")} className="min-h-11 rounded-xl border border-line-strong bg-white px-3 font-normal">
              <option value="">Choose one</option><option value="own_customers">They are my own customers (they brought a vehicle to my garage)</option><option value="customer_agreed">They agreed to give me their details</option><option value="legal_duty">I must keep them by law (tax or warranty records)</option>
            </select>
            <span className="text-[13px] font-normal text-muted">Needed before saving. It is written to the audit log with who imported and when. Details are used only for jobs, bills and service reminders.</span>
          </label>
          <div className="flex gap-3"><Btn kind="secondary" onClick={() => setStep(2)}>Back</Btn><Btn disabled={run.isPending || res.summary.ok === 0 || !basis} onClick={() => run.mutate(false)}>Add {res.summary.ok} customers</Btn></div>
        </Card>
      )}
      {step === 4 && res && <Card title="Done"><Note>Added {res.created} customers. {res.summary.duplicate} duplicates and {res.summary.invalid} rows were left out.</Note><div className="flex gap-3"><Link href="/app/customers" className="font-semibold">See customers</Link>{res.summary.duplicate > 0 && <Link href="/app/customers/duplicates" className="font-semibold">Review the {res.summary.duplicate} duplicates</Link>}<Btn kind="secondary" onClick={() => { setStep(1); setRes(null); }}>Import another file</Btn></div></Card>}
      <p className="m-0 text-[13px] text-muted">Only the Owner can import customers. Manager and Accountant can see the list afterwards. Mechanics never see phone numbers.</p>
    </Page>
  );
}
