"use client";
import { useState } from "react";

/** NoAccess second button: "Ask <owner> for access". Shows the owner what to switch on, since only they can change roles. */
export function AskAccess({ owner, need }: { owner: string; need: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="inline-flex min-h-11 items-center justify-center rounded-xl border border-line-strong bg-card px-[18px] text-[15px] font-semibold hover:bg-paper">Ask {owner} for access</button>
      {open && <p role="status" className="w-full text-sm text-ink-2">Tell {owner}: open Roles and permissions and switch on “{need}” for your role.</p>}
    </>
  );
}
