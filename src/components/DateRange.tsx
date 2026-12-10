"use client";
import { useState } from "react";
import { monthStartIST, todayIST } from "@/lib/dates";
import { Field, Input } from "@/components/ui";

/** From/To picker defaulting to month to date (what the reports API defaults to). */
export function useRange() {
  const [from, setFrom] = useState(monthStartIST()); const [to, setTo] = useState(todayIST());
  const picker = (
    <div className="mb-4 flex flex-wrap gap-3">
      <Field label="From"><Input type="date" value={from} max={to} onChange={(e) => setFrom(e.target.value)} /></Field>
      <Field label="To"><Input type="date" value={to} min={from} onChange={(e) => setTo(e.target.value)} /></Field>
    </div>
  );
  return { from, to, picker };
}
