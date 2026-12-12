import { body, request } from "./api";

/** Job-step endpoints (check-in, health check, estimate, extra work, QC, handover, voice). Shapes are in garage-os-backend/src/modules/jobsteps. */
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
  clearSign: (id: string) => send("DELETE", `/jobs/${id}/checkin/sign`),
  addPhoto: (id: string, b: J) => send("POST", `/jobs/${id}/photos`, b),
  photos: (id: string, area: string) => get(`/jobs/${id}/photos?area=${area}`),
  delPhoto: (id: string, p: string) => send("DELETE", `/jobs/${id}/photos/${p}`),
  health: (id: string) => get(`/jobs/${id}/health`),
  startHealth: (id: string, templateId?: string) => send("POST", `/jobs/${id}/health`, templateId ? { templateId } : {}),
  healthItems: (id: string, items: J[]) => send("PATCH", `/jobs/${id}/health/items`, { items }),
  healthNote: (id: string, customerNote: string | null) => send("PATCH", `/jobs/${id}/health`, { customerNote }),
  finishHealth: (id: string) => send("POST", `/jobs/${id}/health/finish`),
  shareHealth: (id: string) => send("POST", `/jobs/${id}/health/share`),
  healthToEstimate: (id: string, key: string, add: boolean) => send("POST", `/jobs/${id}/health/estimate`, { key, add }),
  templates: () => get(`/health-templates`),
  template: (id: string) => get(`/health-templates/${id}`),
  createTemplate: (b: J) => send("POST", `/health-templates`, b),
  patchTemplate: (id: string, b: J) => send("PATCH", `/health-templates/${id}`, b),
  dupTemplate: (id: string) => send("POST", `/health-templates/${id}/duplicate`),
  delTemplate: (id: string) => send("DELETE", `/health-templates/${id}`),
  estimate: (id: string) => get(`/jobs/${id}/estimate`),
  patchEstimate: (id: string, b: J) => send("PATCH", `/jobs/${id}/estimate`, b),
  addEstLine: (id: string, b: J) => send("POST", `/jobs/${id}/estimate/lines`, b),
  patchEstLine: (id: string, l: string, b: J) => send("PATCH", `/jobs/${id}/estimate/lines/${l}`, b),
  delEstLine: (id: string, l: string) => send("DELETE", `/jobs/${id}/estimate/lines/${l}`),
  sendEstimate: (id: string) => send("POST", `/jobs/${id}/estimate/send`),
  newVersion: (id: string) => send("POST", `/jobs/${id}/estimate/new-version`),
  respondEstimate: (id: string, b: J) => send("POST", `/jobs/${id}/estimate/respond`, b),
  extra: (id: string, eid?: string) => get(`/jobs/${id}/extra${eid ? `?id=${eid}` : ""}`),
  createExtra: (id: string, b: J) => send("POST", `/jobs/${id}/extra`, b),
  patchExtra: (id: string, e: string, b: J) => send("PATCH", `/jobs/${id}/extra/${e}`, b),
  addExtraLine: (id: string, e: string, b: J) => send("POST", `/jobs/${id}/extra/${e}/lines`, b),
  patchExtraLine: (id: string, e: string, l: string, b: J) => send("PATCH", `/jobs/${id}/extra/${e}/lines/${l}`, b),
  delExtraLine: (id: string, e: string, l: string) => send("DELETE", `/jobs/${id}/extra/${e}/lines/${l}`),
  sendExtra: (id: string, e: string) => send("POST", `/jobs/${id}/extra/${e}/send`),
  remindExtra: (id: string, e: string) => send("POST", `/jobs/${id}/extra/${e}/remind`),
  answerExtra: (id: string, e: string, b: J) => send("POST", `/jobs/${id}/extra/${e}/answer`, b),
  qc: (id: string) => get(`/jobs/${id}/qc`),
  saveQc: (id: string, b: J) => send("PUT", `/jobs/${id}/qc`, b),
  submitQc: (id: string) => send("POST", `/jobs/${id}/qc/submit`),
  sendBack: (id: string, note: string) => send("POST", `/jobs/${id}/qc/send-back`, { note }),
  markReady: (id: string) => send("POST", `/jobs/${id}/qc/ready`),
  handover: (id: string) => get(`/jobs/${id}/handover`),
  saveHandover: (id: string, b: J) => send("PUT", `/jobs/${id}/handover`, b),
  closeJob: (id: string) => send("POST", `/jobs/${id}/handover/close`),
  voice: () => get(`/voice-notes`),
  createVoice: (b: J) => send("POST", `/voice-notes`, b),
  patchVoice: (id: string, b: J) => send("PATCH", `/voice-notes/${id}`, b),
  voiceToJob: (id: string) => send("POST", `/voice-notes/${id}/add-to-job`),
};

export const STEP_ROUTES: Record<string, (id: string) => string> = {
  new: (id) => `/app/jobs/${id}`, checkin: (id) => `/app/jobs/${id}/check-in`, health: (id) => `/app/jobs/${id}/health`,
  estimate: (id) => `/app/jobs/${id}/estimate`, work: (id) => `/app/jobs/${id}`, extra: (id) => `/app/jobs/${id}/extra-work`,
  qc: (id) => `/app/jobs/${id}/qc`, handover: (id) => `/app/jobs/${id}/handover`, bill: (id) => `/app/jobs/${id}`,
};
export const STEP_LABELS: Record<string, string> = {
  new: "New job", checkin: "Check-in", health: "Health check", estimate: "Estimate", work: "Work (job card)", extra: "Extra work", qc: "Quality check", handover: "Handover", bill: "Bill",
};
export const inr = (paise: number | null | undefined) => (paise == null ? "" : "₹" + (paise / 100).toLocaleString("en-IN", { maximumFractionDigits: 2 }));
export const toPaise = (s: string) => { const n = Number(s.replace(/[₹,\s]/g, "")); return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) : null; };
export const waLink = (phone: string | undefined | null, text: string) => {
  const d = (phone ?? "").replace(/\D/g, "");
  if (!d || /x/i.test(phone ?? "")) return `https://wa.me/?text=${encodeURIComponent(text)}`;
  return `https://wa.me/${d.length === 10 ? "91" + d : d}?text=${encodeURIComponent(text)}`;
};
export const appOrigin = () => (typeof window === "undefined" ? "" : window.location.origin);
export const DEFAULT_FOR: Record<string, string> = { cars: "Cars", two_wheelers: "Two-wheelers", electric: "Electric cars", seasonal: "Seasonal", before_purchase: "Before purchase" };
