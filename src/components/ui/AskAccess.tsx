"use client";
import { useT } from "@/lib/i18n";
import { useState } from "react";

/** NoAccess second button: "Ask <owner> for access". Shows the owner what to switch on, since only they can change roles. */
export function AskAccess({ owner, need }: { owner: string; need: string }) {
  const tr = useT();
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="inline-flex min-h-11 items-center justify-center rounded-xl border border-line-strong bg-card px-[18px] text-[15px] font-semibold hover:bg-paper">{tr("Ask {a} for access", { a: owner })}</button>
      {open && <p role="status" className="w-full text-sm text-ink-2">{tr("Tell {a}: open Roles and permissions and switch on “{b}” for your role.", { a: owner, b: need })}</p>}
    </>
  );
}
