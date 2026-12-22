import { tk } from "@/lib/i18n";
import { body, request } from "./api";
import { callablePhone } from "./phone";

/** Job-flow endpoints (canvas page 6, contract: docs/garage-os/JOB_FLOW_V2.md). 4 steps: new job and check-in, estimate and work, bill, handover. */
export type J = any;
const get = (p: string) => request<J>(p);
const send = (m: string, p: string, b?: unknown) => request<J>(p, { method: m, body: b === undefined ? undefined : body(b) });

export const steps = {
  steps: (id: string) => get(`/jobs/${id}/steps`),
  tick: (id: string, line: string, done: boolean) => send("PATCH", `/jobs/${id}/work/${line}`, { done }),
  askPart: (id: string, part: string) => send("POST", `/jobs/${id}/part-ask`, { part }),
  print: (id: string, prices: boolean) => get(`/jobs/${id}/print${prices ? "" : "?prices=hide"}`),
  checkin: (id: string) => get(`/jobs/${id}/checkin`),
  saveCheckin: (id: string, b: J) => send("PUT", `/jobs/${id}/checkin`, b),
  sign: (id: string, b: J) => send("POST", `/jobs/${id}/checkin/sign`, b),
  addPhoto: (id: string, b: J) => send("POST", `/jobs/${id}/photos`, b),
  photos: (id: string, area: string) => get(`/jobs/${id}/photos?area=${area}`),
  /** One box: plate (any spacing or case) or phone number. A phone number can match several cars. */
  lookup: (q: string, phone?: string) => get(`/customers/lookup?q=${encodeURIComponent(q)}${phone ? `&phone=${encodeURIComponent(phone)}` : ""}`),
  /** Staff presses "Customer said yes on call". The server records who and when. */
  approveByCall: (id: string, lineIds: string[]) => send("POST", `/jobs/${id}/lines/approve`, { lineIds, via: "call" }),
  /** Owner or manager only. */
  setMechanic: (id: string, mechanicId: string | null) => send("PATCH", `/jobs/${id}`, { mechanicId }),
  /** The discount lives on the estimate (the estimate is now part of the job card). */
  estimate: (id: string) => get(`/jobs/${id}/estimate`),
  sendEstimate: (id: string) => send("POST", `/jobs/${id}/estimate/send`),
  newEstimateVersion: (id: string) => send("POST", `/jobs/${id}/estimate/new-version`),
  setDiscount: (id: string, discountPaise: number) => send("PATCH", `/jobs/${id}/estimate`, { discountPaise }),
  handover: (id: string) => get(`/jobs/${id}/handover`),
  saveHandover: (id: string, b: J) => send("PUT", `/jobs/${id}/handover`, b),
  gatePass: (id: string) => send("POST", `/jobs/${id}/gatepass`),
  /** 409 until paid + udhaar = total. */
  closeJob: (id: string) => send("POST", `/jobs/${id}/close`),
  quick: (b: J) => send("POST", `/jobs/quick`, b),
};

export const STEP_ROUTES: Record<string, (id: string) => string> = {
  new: (id) => `/app/jobs/${id}/checkin`, work: (id) => `/app/jobs/${id}`, bill: (id) => `/app/jobs/${id}/bill`, handover: (id) => `/app/jobs/${id}/handover`,
};
export const STEP_LABELS: Record<string, string> = { new: tk("New job & check-in"), work: tk("Estimate & work"), bill: tk("Bill"), handover: tk("Handover") };
export const inr = (paise: number | null | undefined) => (paise == null ? "" : "₹" + (paise / 100).toLocaleString("en-IN", { maximumFractionDigits: 2 }));
export const toPaise = (s: string) => { const n = Number(s.replace(/[₹,\s]/g, "")); return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) : null; };
export const waLink = (phone: string | undefined | null, text: string) => {
  const d = callablePhone(phone);
  if (!d) return `https://wa.me/?text=${encodeURIComponent(text)}`;
  return `https://wa.me/${d.length === 10 ? "91" + d : d}?text=${encodeURIComponent(text)}`;
};
