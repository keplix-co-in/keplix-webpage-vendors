"use client";
import { useState } from "react";
import { monthStartIST, shiftMonth, monthIST, todayIST, daysInMonth } from "@/lib/dates";
import { Field, Input } from "@/components/ui";
import { useT } from "@/lib/i18n";

/** From/To picker with Today / Last 7 days / This month / Last month presets. Defaults to month to date (what the reports API defaults to). */
export function useRange() {
  const tr = useT();
  const [from, setFrom] = useState(monthStartIST()); const [to, setTo] = useState(todayIST());
  const preset = (p: "today" | "7" | "month" | "last") => {
    const t = todayIST();
    if (p === "today") { setFrom(t); setTo(t); }
    else if (p === "7") { setFrom(new Date(new Date(`${t}T00:00:00Z`).getTime() - 6 * 86_400_000).toISOString().slice(0, 10)); setTo(t); }
    else if (p === "month") { setFrom(monthStartIST()); setTo(t); }
    else { const m = shiftMonth(monthIST(), -1); setFrom(`${m}-01`); setTo(`${m}-${String(daysInMonth(m)).padStart(2, "0")}`); }
  };
  const btn = "min-h-11 rounded-xl border border-line-strong bg-card px-3.5 text-sm font-semibold hover:bg-paper";
  const picker = (
    <div className="flex flex-wrap items-end gap-3.5 rounded-2xl border border-line bg-card p-[18px]">
      <Field label={tr("From")} hint={tr("First day to count.")}><Input type="date" value={from} max={to} onChange={(e) => setFrom(e.target.value)} /></Field>
      <Field label={tr("To")} hint={tr("Last day to count.")}><Input type="date" value={to} min={from} onChange={(e) => setTo(e.target.value)} /></Field>
      <div className="flex flex-wrap gap-2 pb-6">
        <button type="button" className={btn} onClick={() => preset("today")}>{tr("Today")}</button>
        <button type="button" className={btn} onClick={() => preset("7")}>{tr("Last 7 days")}</button>
        <button type="button" className={btn} onClick={() => preset("month")}>{tr("This month")}</button>
        <button type="button" className={btn} onClick={() => preset("last")}>{tr("Last month")}</button>
      </div>
    </div>
  );
  return { from, to, picker };
}
