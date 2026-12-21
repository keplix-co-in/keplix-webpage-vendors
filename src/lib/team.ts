import { translate } from "@/lib/i18n";
import { body, qs, request, type AttStatus, type Role, type Staff } from "@/lib/api";

/**
 * Team, settings and report calls added for the canvas match (staff profile, custom roles, garage profile, audit filters,
 * report extras). Kept out of api.ts so the shared client is not edited by several people at once.
 */
export interface StaffProfile extends Staff {
  title: string | null; joinedOn: string | null; lastActiveAt: string | null;
  /** A person who has not set a PIN yet: when their invite runs out. Never the link or the code. */
  invite?: { expiresAt: string; expired: boolean } | null;
  /** Owner only: the server leaves these out for everyone else. */
  salaryType?: "monthly" | "daily" | null; salaryPaise?: number | null;
}
export interface StaffDetail {
  staff: StaffProfile; month: string;
  jobs: { id: string; number: number; status: string; complaint: string; createdAt: string; vehicle: { plate: string; make?: string | null; model?: string | null } | null }[] | null;
  openJobs: { id: string; number: number }[] | null;
  attendance: { date: string; status: AttStatus }[] | null;
}
export interface StaffInput { name: string; phone: string; roleId: string; title?: string | null; salaryType?: "monthly" | "daily" | null; salaryPaise?: number | null; joinedOn?: string | null }

/** One workshop in the Branches block of the garage profile (stored as settings "branches"). Only the first block of fields is edited on screen. */
export interface Branch { id: string; name: string; phone: string; address: string; manager: string; gstin: string; prefix: string; nextBill: number; jobPrefix: string; stockLocation: string; lowStockTo: string; allowMove: boolean; active: boolean; main: boolean }

export interface GarageProfile {
  vehicleType?: "car" | "bike" | "both";
  id: string; name: string; phone?: string; city?: string; gstType?: "regular" | "composition" | "unregistered"; gstin?: string | null;
  upiId?: string | null; upiName?: string | null; upiVerifiedAt?: string | null; plan?: string;
  logoDataUrl?: string | null;
  address?: string | null; placeOfSupply?: string | null; invoicePrefix?: string | null;
  bankAccountName?: string | null; bankName?: string | null; bankAccountNo?: string | null; bankIfsc?: string | null; showBank?: boolean;
  hoursOpen?: string | null; hoursClosed?: string | null; languages?: string[]; billTerms?: string | null;
  nextBillNumber: number; lastBill: { number: number; customerName: string | null } | null;
}

export interface AuditRow {
  id: string; action: string; entity: string; entityId: string; target: string; before?: unknown; after?: unknown; createdAt: string;
  actor: { id: string; name: string; role: string } | null;
}
export interface AuditResult { total: number; people: { id: string; name: string; role: string }[]; logs: AuditRow[] }
export type AuditKind = "money" | "payments" | "staff" | "settings" | "logins";

export interface AttendanceRegisterX {
  month: string; staff: { membershipId: string; name: string; role: string; title: string | null }[];
  entries: { membershipId: string; date: string; status: AttStatus; overtimeMins: number }[];
  summary: Record<string, Partial<Record<AttStatus, number>>>; overtime: Record<string, number>;
}

export interface SalesPrev { from: string; to: string; billedPaise: number; collectedPaise: number; jobs: number; avgBillPaise: number }
export interface SalesExtra { taxPaise: number; unpaidPaise: number; paidByMode: { method: string; amountPaise: number }[]; paidUnrecordedPaise: number; otherPaise: number; topServices: { name: string; jobs: number; amountPaise: number }[]; prev: SalesPrev }
export interface PartsExtra { brands: { brand: string; revenuePaise: number }[]; billCount: number; labourPaise: number; parts: { brand?: string | null }[] }
export interface ExpenseMonth { month: string; categories: { categoryId: string; name: string; amountPaise: number }[]; totalPaise: number; salesBeforeGstPaise: number }

export const teamApi = {
  staffDetail: (id: string) => request<StaffDetail>(`/staff/${id}`),
  staffList: () => request<{ staff: StaffProfile[] }>("/staff").then((r) => r.staff),
  addStaff: (b: StaffInput) => request<{ staff: StaffProfile }>("/staff", { method: "POST", body: body(b) }).then((r) => r.staff),
  patchStaff: (id: string, b: Partial<StaffInput> & { active?: boolean }) => request<{ staff: StaffProfile }>(`/staff/${id}`, { method: "PATCH", body: body(b) }).then((r) => r.staff),
  garage: () => request<{ garage: GarageProfile }>("/garage").then((r) => r.garage),
  patchGarage: (b: Record<string, unknown>) => request<{ garage: GarageProfile }>("/garage", { method: "PATCH", body: body(b) }).then((r) => r.garage),
  createRole: (b: { name: string; permissions: string[] }) => request<{ role: Role }>("/roles", { method: "POST", body: body(b) }).then((r) => r.role),
  renameRole: (id: string, b: { name?: string; permissions?: string[] }) => request<{ role: Role }>(`/roles/${id}`, { method: "PATCH", body: body(b) }).then((r) => r.role),
  deleteRole: (id: string) => request<null>(`/roles/${id}`, { method: "DELETE" }),
  audit: (p: { person?: string; kind?: AuditKind; from?: string; to?: string; limit?: number; before?: string }) =>
    request<AuditResult>(`/audit${qs({ ...p, limit: p.limit ? String(p.limit) : undefined })}`),
  attendance: (month?: string) => request<AttendanceRegisterX>(`/attendance${qs({ month })}`),
  setAttendance: (b: { membershipId: string; date: string; status: AttStatus; overtimeMins?: number }) =>
    request<{ attendance: { membershipId: string; date: string; status: AttStatus; overtimeMins: number } }>("/attendance", { method: "PUT", body: body(b) }).then((r) => r.attendance),
};

/** "Now", "8 min ago", "1 h ago", "2 days ago" for the Last active column. */
export function ago(iso: string | null | undefined, now = Date.now(), tr: (en: string, vars?: Record<string, string | number>) => string = (en, vars) => translate("en", en, vars)): string {
  if (!iso) return "Never";
  const m = Math.max(0, Math.round((now - new Date(iso).getTime()) / 60000));
  if (m < 2) return "Now";
  if (m < 60) return tr("{a} min ago", { a: m });
  const h = Math.round(m / 60);
  if (h < 24) return tr("{a} h ago", { a: h });
  const d = Math.round(h / 24);
  return d === 1 ? tr("Yesterday") : tr("{a} days ago", { a: d });
}
/** Staff logins included in every plan; the owner login is free. */
export const INCLUDED_LOGINS = 5;
export const EXTRA_LOGIN_PAISE = 9900;
export const initials = (name: string) => { const p = name.trim().split(/\s+/); return ((p[0]?.[0] ?? "?") + (p.length > 1 ? p[p.length - 1][0] : "")).toUpperCase(); };
// One WhatsApp helper for the app: the moneyUi one (also rejects masked numbers).
export { waLink } from "./moneyUi";
