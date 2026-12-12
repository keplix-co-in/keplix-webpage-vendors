"use client";
import { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ErrorNote, Loading } from "@/components/ui";
import { ALink, Chip, NoAccess, Page, TitleBlock, HINT } from "@/components/work";
import { useCan } from "@/hooks/useMe";
import { DEFAULT_FOR, steps, type J } from "@/lib/steps";

const GOOD = new Set(["cars", "two_wheelers", "electric"]);

export default function Templates() {
  const can = useCan(); const qc = useQueryClient();
  const q = useQuery({ queryKey: ["health-templates"], queryFn: steps.templates, enabled: can("garage.edit") });
  const [sel, setSel] = useState(0);
  const dup = useMutation({ mutationFn: (id: string) => steps.dupTemplate(id), onSuccess: () => void qc.invalidateQueries({ queryKey: ["health-templates"] }) });
  if (!can("garage.edit")) return <Page><NoAccess need="Edit health check templates" /></Page>;
  if (q.isLoading) return <Loading />;
  const list: J[] = q.data?.templates ?? [];
  const t = list[Math.min(sel, Math.max(0, list.length - 1))];
  const grid = "grid-cols-[minmax(0,1.6fr)_70px_90px_130px_190px]";
  return (
    <Page>
      <Link href="/app/settings/health-checks/new" className="inline-flex min-h-8 items-center gap-1.5 text-sm font-semibold no-underline"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M19 12H5M11 6l-6 6 6 6" /></svg>Health check builder</Link>
      <TitleBlock title="Health check templates" subtitle="The checklists your mechanics follow. Pick one for each type of vehicle."><ALink href="/app/settings/health-checks/new" kind="primary">New template</ALink></TitleBlock>
      <ErrorNote error={q.error ?? dup.error} />
      <div className="flex flex-wrap items-start gap-6">
        <section className="flex min-w-0 flex-[999_1_560px] flex-col gap-3.5 rounded-2xl border border-line bg-white p-5">
          <h2 className="m-0 font-sans text-[17px] font-[650] tracking-normal">Templates</h2>
          <div role="table" aria-label="Templates" className="flex flex-col overflow-x-auto"><div style={{ minWidth: 700 }}>
            <div role="row" className={`grid gap-3 px-1 py-2 text-xs font-[650] uppercase tracking-[.06em] text-ink-2 ${grid}`}><span role="columnheader">Template</span><span role="columnheader">Items</span><span role="columnheader">Used</span><span role="columnheader">Default for</span><span role="columnheader" className="text-right">Actions</span></div>
            {list.map((r, i) => (
              <div role="row" key={r.id} className={`grid items-center gap-3 rounded-lg px-1 py-3 text-[15px] ${grid}`} style={{ background: i === sel ? "#fff0e6" : "transparent" }}>
                <span role="cell" className="flex min-w-0 flex-col"><button type="button" onClick={() => setSel(i)} className="min-h-6 text-left font-[650]">{r.name}</button><span className="text-[13px] text-ink-2">{r.note}</span></span>
                <span role="cell">{r.itemCount}</span><span role="cell">{r.usedCount} times</span>
                <span role="cell">{r.defaultFor ? <Chip tone={GOOD.has(r.defaultFor) ? "done" : "received"}>{DEFAULT_FOR[r.defaultFor]}</Chip> : <span className="text-ink-2">None</span>}</span>
                <span role="cell" className="flex gap-2"><Link href={`/app/settings/health-checks/${r.id}`} className="inline-flex min-h-10 items-center gap-1.5 rounded-[10px] border border-line-strong bg-white px-3 text-sm font-semibold text-ink no-underline">Edit</Link><button type="button" onClick={() => dup.mutate(r.id)} className="inline-flex min-h-10 items-center gap-1.5 rounded-[10px] border border-line-strong bg-white px-3 text-sm font-semibold text-ink">Duplicate</button></span>
              </div>
            ))}
          </div></div>
          <p className={HINT}>The default template opens automatically when a job for that vehicle type starts a health check.</p>
        </section>
        {t && (
          <aside className="sticky top-4 flex min-w-0 flex-[1_1_320px] flex-col gap-3 rounded-2xl border border-line bg-white p-5">
            <h2 className="m-0 font-sans text-[17px] font-[650] tracking-normal">{t.name}</h2>
            <span className="text-sm text-ink-2">{t.itemCount} items in {t.sections.length} sections</span>
            <ol className="m-0 flex list-none flex-col gap-2 p-0">{t.sections.map((s: J) => <li key={s.name} className="flex justify-between gap-2.5 rounded-[10px] border border-line-soft bg-paper px-3 py-2.5 text-sm"><span className="font-semibold">{s.name}</span><span className="text-ink-2">{s.count} items</span></li>)}</ol>
            <div className="flex flex-col gap-1.5"><span className="text-[13px] font-semibold text-ink-2">Default for</span><div className="flex flex-wrap gap-2"><span className="rounded-full bg-ink px-3 py-1.5 text-[13px] font-[650] text-paper">{t.defaultFor ? DEFAULT_FOR[t.defaultFor] : "None"}</span></div></div>
          </aside>
        )}
      </div>
      <p className={HINT}>Owner and Manager build, edit and set defaults. Mechanics use the templates inside a job but do not open this page. Accountants do not need it.</p>
    </Page>
  );
}
