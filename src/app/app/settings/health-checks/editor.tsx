"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation } from "@tanstack/react-query";
import { ErrorNote } from "@/components/ui";
import { Btn, FIELD_INPUT, FIELD_LABEL, HINT, Page, Section, TitleBlock } from "@/components/work";
import { DEFAULT_FOR, steps, type J } from "@/lib/steps";

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "").slice(0, 30) || "x";

/** Create or edit a health check template: name, default vehicle type, sections and items. */
export function TemplateEditor({ initial }: { initial?: J }) {
  const router = useRouter();
  const [name, setName] = useState<string>(initial?.name ?? ""); const [note, setNote] = useState<string>(initial?.note ?? "");
  const [def, setDef] = useState<string>(initial?.defaultFor ?? "");
  const [secs, setSecs] = useState<{ name: string; items: { key: string; label: string; kind: string }[] }[]>(initial?.sections ?? [{ name: "", items: [] }]);
  const save = useMutation({
    mutationFn: () => {
      const sections = secs.filter((s) => s.name.trim() && s.items.length).map((s) => ({ name: s.name.trim(), items: s.items.filter((i) => i.label.trim()).map((i) => ({ key: i.key || `${slug(s.name)}.${slug(i.label)}`, label: i.label.trim(), kind: i.kind })) }));
      const b = { name: name.trim(), note: note.trim() || null, defaultFor: def || null, sections };
      return initial ? steps.patchTemplate(initial.id, b) : steps.createTemplate(b);
    },
    onSuccess: () => router.push("/app/settings/health-checks"),
  });
  const upd = (i: number, f: (s: (typeof secs)[number]) => (typeof secs)[number]) => setSecs(secs.map((s, k) => (k === i ? f(s) : s)));
  return (
    <Page>
      <TitleBlock title={initial ? "Edit template" : "New template"} subtitle="Sections and the items a mechanic marks OK, Soon or Urgent." />
      <ErrorNote error={save.error} />
      <Section id="t-basic" title="Template">
        <label className="flex flex-col gap-1.5"><span className={FIELD_LABEL}>Name</span><input className={FIELD_INPUT} value={name} onChange={(e) => setName(e.target.value)} /></label>
        <label className="flex flex-col gap-1.5"><span className={FIELD_LABEL}>Short note</span><input className={FIELD_INPUT} value={note} onChange={(e) => setNote(e.target.value)} /></label>
        <label className="flex flex-col gap-1.5"><span className={FIELD_LABEL}>Default for</span><select className={FIELD_INPUT} value={def} onChange={(e) => setDef(e.target.value)}><option value="">None</option>{Object.entries(DEFAULT_FOR).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select><span className={HINT}>Opens automatically for that vehicle type.</span></label>
      </Section>
      {secs.map((s, i) => (
        <Section key={i} id={`t-s${i}`} title={`Section ${i + 1}`} aside={<button type="button" className="text-sm font-semibold text-bad" onClick={() => setSecs(secs.filter((_, k) => k !== i))}>Remove section</button>}>
          <label className="flex flex-col gap-1.5"><span className={FIELD_LABEL}>Section name</span><input className={FIELD_INPUT} value={s.name} onChange={(e) => upd(i, (x) => ({ ...x, name: e.target.value }))} /></label>
          {s.items.map((it, k) => (
            <div key={k} className="flex gap-2"><input className={FIELD_INPUT} aria-label={`Item ${k + 1}`} value={it.label} onChange={(e) => upd(i, (x) => ({ ...x, items: x.items.map((y, j) => (j === k ? { ...y, label: e.target.value } : y)) }))} />
              <button type="button" aria-label="Remove item" className="min-h-11 min-w-11 text-bad" onClick={() => upd(i, (x) => ({ ...x, items: x.items.filter((_, j) => j !== k) }))}>×</button></div>
          ))}
          <Btn kind="secondary" type="button" onClick={() => upd(i, (x) => ({ ...x, items: [...x.items, { key: "", label: "", kind: "status" }] }))}>Add item</Btn>
        </Section>
      ))}
      <div className="flex gap-2.5"><Btn kind="secondary" type="button" onClick={() => setSecs([...secs, { name: "", items: [] }])}>Add section</Btn><Btn type="button" disabled={save.isPending || !name.trim()} onClick={() => save.mutate()}>Save template</Btn></div>
    </Page>
  );
}
