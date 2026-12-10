import Link from "next/link";
import type { ReactNode } from "react";
import { ICON, Icon } from "@/components/marketing/shared";
import { TextField } from "./parts";

export type Form = { ownerName: string; garageName: string; city: string; address: string; phone: string; gstType: "regular" | "composition" | "unregistered"; gstin: string; upiId: string };
export type StaffRow = { name: string; phone: string };
export type Invite = { name: string; url: string; text: string; phone: string };

export const STEP_LABELS = ["Step 1 of 4: Garage details", "Step 2 of 4: GST", "Step 3 of 4: UPI payments", "Step 4 of 4: Your team", "All done"];

export function StepHead({ title, sub }: { title: string; sub?: string }) {
  return <div className="flex flex-col gap-1.5"><h1 className="m-0 text-balance font-heading text-[28px] font-bold leading-[1.15] tracking-[-0.025em]">{title}</h1>{sub && <p className="m-0 text-[15px] leading-[1.5] text-ink-2">{sub}</p>}</div>;
}
const Col = ({ children }: { children: ReactNode }) => <div className="flex flex-col gap-5">{children}</div>;

export function StepGarage({ f, set }: { f: Form; set: (k: keyof Form, v: string) => void }) {
  return (
    <Col><StepHead title="Tell us about your garage" sub="This is printed on your estimates and bills." />
      <TextField id="oname" label="Your name" autoComplete="name" required value={f.ownerName} onChange={(e) => set("ownerName", e.target.value)} />
      <TextField id="gname" label="Garage name" required value={f.garageName} onChange={(e) => set("garageName", e.target.value)} />
      <TextField id="addr" label="Address" autoComplete="street-address" optional help="Printed on your bills." value={f.address} onChange={(e) => set("address", e.target.value)} />
      <TextField id="city" label="City" autoComplete="address-level2" required value={f.city} onChange={(e) => set("city", e.target.value)} />
      <TextField id="gmob" label="Garage phone" type="tel" inputMode="tel" autoComplete="tel" required help="Customers see this on their link pages." value={f.phone} onChange={(e) => set("phone", e.target.value)} />
    </Col>
  );
}

const GST = [
  ["regular", "Regular", "You collect GST and file returns. Bills show CGST and SGST."],
  ["composition", "Composition", 'Flat tax scheme. Bills say "Bill of supply", no GST shown.'],
  ["unregistered", "Unregistered", "No GSTIN yet. Simple bills without tax."],
] as const;
export function StepGst({ f, set }: { f: Form; set: (k: keyof Form, v: string) => void }) {
  return (
    <Col><StepHead title="How is your garage registered for GST?" sub="Garage OS will put the right taxes on your bills." />
      <div role="group" aria-label="GST type" className="flex flex-col gap-2.5">
        {GST.map(([k, title, note]) => {
          const on = f.gstType === k;
          return (
            <button key={k} type="button" aria-pressed={on} onClick={() => set("gstType", k)}
              className={`flex min-h-16 flex-col gap-0.5 rounded-xl px-4 py-3 text-left text-ink ${on ? "border-2 border-accent bg-[#fff0e6]" : "border border-line-strong bg-white"}`}>
              <span className="text-[15px] font-semibold">{title}</span><span className="text-[13px] text-ink-2">{note}</span>
            </button>
          );
        })}
      </div>
      {f.gstType === "regular" && <TextField id="gstin" label="GSTIN" autoCapitalize="characters" maxLength={15} help="15 letters and numbers, from your GST certificate." value={f.gstin} onChange={(e) => set("gstin", e.target.value.toUpperCase())} />}
    </Col>
  );
}

export function StepUpi({ f, set }: { f: Form; set: (k: keyof Form, v: string) => void }) {
  return (
    <Col><StepHead title="Where should customer UPI money go?" sub="Customers pay straight to this UPI ID. Garage OS takes ₹0." />
      <TextField id="upi" label="Your UPI ID" autoCapitalize="none" placeholder="yourname@bank" help="We will show a QR with this ID on every bill." value={f.upiId} onChange={(e) => set("upiId", e.target.value.trim())} />
      <div className="rounded-xl bg-[#fff0e6] px-4 py-3.5 text-sm leading-[1.5] text-accent-dark">Test it: pay yourself ₹1 from your own phone. Then you know the QR works before a real customer pays.</div>
    </Col>
  );
}

export function StepTeam({ rows, setRows, busy, onSend, invites }: { rows: StaffRow[]; setRows: (r: StaffRow[]) => void; busy: boolean; onSend: () => void; invites: Invite[] }) {
  const upd = (i: number, k: keyof StaffRow, v: string) => setRows(rows.map((r, j) => (j === i ? { ...r, [k]: v } : r)));
  const cls = "h-11 min-w-0 box-border rounded-[10px] border border-line-strong bg-white px-3 text-base";
  return (
    <Col><StepHead title="Add your team (optional)" sub="You can skip this and add people later from Staff." />
      <div className="flex flex-col gap-2.5">
        {rows.map((r, i) => (
          <div key={i} className="grid grid-cols-2 gap-2.5">
            <input aria-label={`Staff ${i + 1} name`} className={cls} value={r.name} onChange={(e) => upd(i, "name", e.target.value)} />
            <input aria-label={`Staff ${i + 1} WhatsApp number`} type="tel" inputMode="tel" className={cls} value={r.phone} onChange={(e) => upd(i, "phone", e.target.value)} />
          </div>
        ))}
        <button type="button" onClick={() => setRows([...rows, { name: "", phone: "" }])} className="self-start text-sm font-semibold text-ink underline">Add another person</button>
        <span className="text-[13px] text-muted">Each person gets a WhatsApp link to set their own PIN. Mechanics never see prices or customer phone numbers.</span>
        <button type="button" onClick={onSend} disabled={busy} className="inline-flex min-h-11 items-center gap-2 self-start rounded-xl border border-line-strong bg-white px-4 text-[15px] font-semibold disabled:opacity-60"><Icon d="M21 3L10 14M21 3l-7 18-4-7-7-4z" stroke={1.8} />Create invite links</button>
        {invites.length > 0 && (
          <ul className="m-0 flex list-none flex-col gap-2 p-0">
            {invites.map((v) => <li key={v.url} className="text-sm"><a className="font-semibold text-ink underline" rel="noopener" href={`https://wa.me/${v.phone}?text=${encodeURIComponent(v.text)}`}>Send {v.name} the WhatsApp invite</a></li>)}
          </ul>
        )}
      </div>
    </Col>
  );
}

const NEXT = [
  ["Create your first job card", "Takes under a minute.", "/app/jobs/new", "M12 5v14M5 12h14"],
  ["Open Today", "See your garage at a glance.", "/app/today", "M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"],
] as const;
export function StepDone({ name }: { name: string }) {
  return (
    <Col>
      <span className="grid size-[52px] place-items-center rounded-[14px] bg-[#d8f3e1] text-ok"><Icon d={ICON.check} size={26} stroke={1.8} /></span>
      <StepHead title="You are ready" sub={`${name} is set up. Your 30-day Business trial has started. Pick what to do first.`} />
      <div className="flex flex-col gap-2.5">
        {NEXT.map(([t, n, href, icon]) => (
          <Link key={href} href={href} className="flex min-h-16 items-center gap-3.5 rounded-xl border border-line-strong bg-white px-4 py-3 text-ink no-underline">
            <span className="grid size-10 flex-none place-items-center rounded-[10px] bg-[#efece5]"><Icon d={icon} size={20} stroke={1.8} /></span>
            <span className="flex flex-col gap-0.5"><span className="text-[15px] font-semibold">{t}</span><span className="text-[13px] text-muted">{n}</span></span>
          </Link>
        ))}
      </div>
    </Col>
  );
}
