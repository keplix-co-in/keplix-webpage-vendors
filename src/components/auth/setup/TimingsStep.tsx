"use client";
import { useState } from "react";
import { setLang, useLang, useT } from "@/lib/i18n";
import { BOX, Choice, Foot, Shell } from "./kit";
import { DAY_KEYS, DAY_NAMES, defaultDays, hoursText, type Day, type DayKey } from "./util";
import type { StepProps } from "./types";

/** Step 3: open or closed for each day, and the screen language. */
export function TimingsStep({ g, busy, err, setErr, back, save }: StepProps) {
  const tr = useT();
  const lang = useLang();
  const [days, setDays] = useState(() => g.openDays ?? defaultDays());
  const change = (k: DayKey, p: Partial<Day>) => setDays((d) => ({ ...d, [k]: { ...d[k], ...p } }));

  function next() {
    const open = DAY_KEYS.filter((k) => days[k].open);
    if (!open.length) return setErr(tr("Keep at least one day open."));
    const bad = open.find((k) => !days[k].from || !days[k].to || days[k].from >= days[k].to);
    if (bad) return setErr(tr("{a}: closing time must be after opening time.", { a: tr(DAY_NAMES[bad]) }));
    // a closed day still needs valid times for the server
    const clean = Object.fromEntries(DAY_KEYS.map((k) => [k, { open: days[k].open, from: days[k].from || "09:00", to: days[k].to || "19:00" }])) as typeof days;
    save({ openDays: clean, ...hoursText(clean), languages: [lang] });
  }

  return (
    <Shell title={tr("Timings and language")} headline={tr("Open when you are.")}>
      <div className="flex flex-col gap-2">
        {DAY_KEYS.map((k) => {
          const day = tr(DAY_NAMES[k]); const d = days[k];
          return (
            <div key={k} role="group" aria-label={day} className="flex flex-col gap-2 rounded-xl border border-[#e6e1d7] bg-white px-3 py-2">
              <label className="flex min-h-11 cursor-pointer items-center justify-between gap-3">
                <span className="text-[15px] font-[650]">{day}</span>
                <span className="flex items-center gap-2 text-sm">{d.open ? tr("Open") : tr("Closed")}<input type="checkbox" className="h-6 w-6 accent-[#c2410c]" checked={d.open} aria-label={tr("{a} open", { a: day })} onChange={(e) => change(k, { open: e.target.checked })} /></span>
              </label>
              {d.open && (
                <div className="grid grid-cols-2 gap-2">
                  <label className="flex min-w-0 flex-col gap-1 text-[13px] font-semibold text-[#3b362f]">{tr("From")}<input type="time" className={BOX} value={d.from} onChange={(e) => change(k, { from: e.target.value })} /></label>
                  <label className="flex min-w-0 flex-col gap-1 text-[13px] font-semibold text-[#3b362f]">{tr("To")}<input type="time" className={BOX} value={d.to} onChange={(e) => change(k, { to: e.target.value })} /></label>
                </div>
              )}
            </div>
          );
        })}
      </div>
      <div role="group" aria-label={tr("Language")} className="flex flex-col gap-1.5">
        <span className="text-[13px] font-semibold text-[#3b362f]">{tr("Language")}</span>
        <div className="grid grid-cols-2 gap-2.5">
          <Choice on={lang === "en"} onPick={() => setLang("en")} title="English" />
          <Choice on={lang === "hi"} onPick={() => setLang("hi")} title="हिंदी" />
        </div>
      </div>
      <Foot err={err} busy={busy} onBack={back} backLabel={tr("Back")} onNext={next} nextLabel={busy ? tr("Saving…") : tr("Save and continue")} />
    </Shell>
  );
}
