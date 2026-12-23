/** Pure rules for the 4-step job flow (canvas page 6). Kept apart from the pages so they can be tested. */

export type Split = { cash: number; upi: number; card: number; udhaar: number };
export const EMPTY_SPLIT: Split = { cash: 0, upi: 0, card: 0, udhaar: 0 };

/** Everything the customer settled (cash, UPI, card) plus what goes on Udhaar. */
export const settled = (s: Split) => s.cash + s.upi + s.card + s.udhaar;
/** What is still unpaid. Never negative. */
export const balancePaise = (total: number, s: Split) => Math.max(0, total - settled(s));
/** The job can only close when paid + udhaar covers the total. */
export const canClose = (total: number, s: Split) => total > 0 && balancePaise(total, s) === 0;
/** Udhaar needs a due date, and it must not be in the past. */
export function udhaarProblem(s: Split, dueDate: string, today: string): string | null {
  if (s.udhaar <= 0) return null;
  if (!dueDate) return "Pick the date the customer will pay the pay-later part.";
  if (dueDate < today) return "The pay-later date cannot be in the past.";
  return null;
}
/** Money paid so far from a bill's payments (confirmed or waiting for a UTR) plus Udhaar. */
export const MONEY_LINE = (s: Split, total: number) => `Paid ${rupees(s.cash + s.upi + s.card)} · Pay later ${rupees(s.udhaar)} · balance ${rupees(balancePaise(total, s))}`;

export const rupees = (paise: number) => "₹" + (paise / 100).toLocaleString("en-IN", { maximumFractionDigits: 2 });

/** The lookup box takes a plate or a phone number. A plate always has letters; digits only means a phone number. */
export function lookupKind(q: string): "empty" | "phone" | "plate" {
  const t = q.trim();
  if (!t) return "empty";
  return /[a-z]/i.test(t) ? "plate" : "phone";
}
/** What we send to the server: plates without spaces in capitals, phones as digits only. */
export function lookupQuery(q: string): string {
  const k = lookupKind(q);
  if (k === "empty") return "";
  return k === "phone" ? q.replace(/\D/g, "").slice(-10) : q.replace(/[^a-z0-9]/gi, "").toUpperCase();
}
/** Wait for at least this many characters before asking the server. */
export const lookupReady = (q: string) => (lookupKind(q) === "phone" ? lookupQuery(q).length === 10 : lookupQuery(q).length >= 6);

/** Per-line approval state shown on the job card. */
export type Approval = "pending" | "whatsapp" | "call" | "declined";
export const APPROVAL_TEXT: Record<Approval, string> = { pending: "Waiting", whatsapp: "Approved on WhatsApp", call: "Approved on call", declined: "Declined" };
/** Older servers only send approved / rejected; map them to the new states. */
export function approvalOf(l: { approval?: string | null; approved?: boolean; rejected?: boolean }): Approval {
  if (l.approval === "pending" || l.approval === "whatsapp" || l.approval === "call" || l.approval === "declined") return l.approval;
  return l.rejected ? "declined" : l.approved ? "whatsapp" : "pending";
}
export const isBillable = (a: Approval) => a === "whatsapp" || a === "call";

export interface TotalLine { kind: string; qty: number; unitPaise?: number; gstRate?: number; approval?: string | null; approved?: boolean; rejected?: boolean }
/** Totals of the lines the customer said yes to (WhatsApp or call). Same maths as the server: the discount is shared across lines before tax. */
export function billTotals(lines: TotalLine[], discountPaise: number, regular: boolean) {
  const live = lines.filter((l) => isBillable(approvalOf(l)));
  const nets = live.map((l) => Math.round(l.qty * (l.unitPaise ?? 0)));
  const gross = nets.reduce((a, b) => a + b, 0);
  const disc = Math.min(Math.max(0, discountPaise), gross);
  let left = disc; let tax = 0;
  live.forEach((l, i) => {
    const share = i === live.length - 1 ? left : Math.round((disc * nets[i]!) / (gross || 1));
    left -= share;
    if (regular) tax += Math.round(((nets[i]! - share) * (l.gstRate ?? 0)) / 100);
  });
  const sum = (k: string) => live.reduce((s, l, i) => s + (l.kind === k ? nets[i]! : 0), 0);
  const taxable = gross - disc;
  const total = taxable + tax;
  return { labour: sum("labour"), parts: sum("part"), discount: disc, taxable, cgst: Math.floor(tax / 2), sgst: tax - Math.floor(tax / 2), roundOff: 0, total };
}

/**
 * An appointment turns into a job on New job and check-in with customer, car and service already filled in.
 * The appointmentId makes the server mark the booking arrived and link it to the job.
 */
export function startJob(a: { id: string; serviceNote?: string | null; customerId?: string; customer?: { id?: string } | null; vehicleId?: string | null; vehicle?: { id?: string } | null }) {
  const p = new URLSearchParams({ appointmentId: a.id, complaint: a.serviceNote ?? "" });
  const customerId = a.customerId ?? a.customer?.id;
  const vehicleId = a.vehicleId ?? a.vehicle?.id;
  if (customerId) p.set("customerId", customerId);
  if (vehicleId) p.set("vehicleId", vehicleId);
  return `/app/jobs/new?${p.toString()}`;
}

/** A part and the "Labour: <part name>" line added with it make one row. Each labour line is used once. */
export function pairLabour<T extends { id: string; kind: string; name: string }>(lines: T[]): { l: T; lab?: T }[] {
  const used = new Set<string>();
  const labOf = new Map<string, T>();
  for (const p of lines.filter((x) => x.kind === "part")) {
    const lab = lines.find((x) => x.kind === "labour" && !used.has(x.id) && x.name === `Labour: ${p.name}`);
    if (lab) { used.add(lab.id); labOf.set(p.id, lab); }
  }
  return lines.filter((x) => !used.has(x.id)).map((l) => ({ l, lab: labOf.get(l.id) }));
}

/** A mechanic's part request the counter has not priced yet (same rule as the server). */
export const isPartAsk = (l: { kind: string; unitPaise?: number; approval?: string | null; approved?: boolean; rejected?: boolean }) =>
  l.kind === "part" && l.unitPaise === 0 && approvalOf(l) === "pending";
/** True while "work done" would be refused: the work has not started and the customer has agreed to nothing. */
export const workDoneBlocked = (status: string, lines: { approval?: string | null; approved?: boolean; rejected?: boolean }[]) =>
  ["received", "inspecting", "estimate_sent", "approved"].includes(status) && !lines.some((l) => isBillable(approvalOf(l)));
