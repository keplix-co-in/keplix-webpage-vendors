"use client";
import { useState, type ReactNode } from "react";

/** The moving street on the home page, with a button to stop it. */
export function Road({ children }: { children: ReactNode }) {
  const [moving, setMoving] = useState(true);
  return (
    <div className="rd" data-mv={moving ? "on" : "off"}>
      {children}
      <button type="button" className="fps" onClick={() => setMoving((m) => !m)} aria-pressed={!moving}>Pause</button>
    </div>
  );
}
