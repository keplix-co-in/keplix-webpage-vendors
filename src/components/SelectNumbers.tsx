"use client";
import { useEffect } from "react";

const numeric = (t: EventTarget | null): t is HTMLInputElement =>
  t instanceof HTMLInputElement && !t.readOnly && (t.type === "number" || t.inputMode === "decimal" || t.inputMode === "numeric");

/** Clicking any number box selects what is in it, so typing replaces the old value (a prefilled 0 no longer turns 520 into 5200). */
export function SelectNumbers() {
  useEffect(() => {
    let fresh: EventTarget | null = null;
    const focus = (e: FocusEvent) => { if (numeric(e.target)) { fresh = e.target; e.target.select(); } };
    // the mouse-up of the same click would otherwise drop the selection
    const up = (e: MouseEvent) => { if (fresh && e.target === fresh) e.preventDefault(); fresh = null; };
    document.addEventListener("focusin", focus);
    document.addEventListener("mouseup", up);
    return () => { document.removeEventListener("focusin", focus); document.removeEventListener("mouseup", up); };
  }, []);
  return null;
}
