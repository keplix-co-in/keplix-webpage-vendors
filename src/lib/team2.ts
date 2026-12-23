import { body, qs, request } from "@/lib/api";

/** Round 5 calls: salary sheet, advances, incentives, per-person overrides, mechanic report, team overview, monthly/profit/customer reports, settings. */
export interface PayRow { membershipId: string; name: string; role: string; type: "monthly" | "daily"; days: number; ratePaise: number; payPaise: number; incentivePaise: number; advancePaise: number; netPaise: number; paid: { mode: string; paidAt: string } | null }
export interface Sheet { month: string; workingDays: number; rows: PayRow[]; totals: { netPaise: number; paidPaise: number; duePaise: number; paidCount: number; advancesCutPaise: number; laterAdvancesPaise: number } }
export interface Rules { perJobPaise: number; sharePct: number; targetPaise: number }
export interface IncRow { membershipId: string; name: string; jobs: number; labourPaise: number; above: number; r1: number; r2: number; total: number }
export interface Advance { id: string; membershipId: string; name: string; amountPaise: number; takenOn: string; deductMonth: string; note: string | null }
export interface MechRow { membershipId: string; name: string; jobs: number; presentHours: number; billedHours: number; efficiencyPct: number | null; quick: number; revenuePaise: number; avgRating: number | null }
export interface TeamRow { membershipId: string; name: string; role: string; jobs: number; hours: number; quick: number; now: { number: number; title: string } | null; attendance: (string | null)[] }
export interface Monthly {
  month: string; garageName: string; upiId: string | null;
  tiles: { billedPaise: number; billedChangePct: number | null; jobs: number; jobsChange: number; avgBillPaise: number; avgBillChangePct: number | null; expensesPaise: number; expensesChangePct: number | null; udhaarPaise: number; udhaarChangePaise: number };
  weeks: { label: string; billedPaise: number }[]; labourPaise: number; partsPaise: number; beforeGstPaise: number; upiPaise: number; cashPaise: number; paidOnDayPaise: number;
  udhaar: { openingPaise: number; newPaise: number; recoveredPaise: number; closingPaise: number; waitingForCheckPaise?: number };
  gst: { cgstPaise: number; sgstPaise: number; igstPaise?: number; totalPaise: number; taxablePaise: number };
  topServices: { name: string; jobs: number; amountPaise: number }[]; expenses: { categoryId: string; name: string; amountPaise: number }[]; expensesTotalPaise: number; expensesGstClaimedPaise?: number; expensesNetPaise?: number;
  compare: { prevMonth: string; rows: { key: string; label: string; prev: number; cur: number; changePct: number | null }[] };
}
export interface ProfitRow { jobId: string; number: number; plate: string; car: string; type: string; billedPaise: number; partsCostPaise: number; mechanicTimePaise: number; hours: number; profitPaise: number; marginPct: number; costMissing: boolean; low: boolean }
export interface CustRow { customer: { id: string; name: string; phone?: string | null }; visits?: number; spentPaise: number; last: string; plate: string; car?: string; monthsAway?: number }
export interface SettingsRes<T> { section: string; values: T; canEdit: boolean }
export interface PlanInfo { plan: string; planName: string; trialDaysLeft: number; onTrial: boolean; ended?: boolean; usage: { logins: number; loginsIncluded: number | null; jobsThisMonth: number; jobsIncluded: number | null }; plans: { key: string; name: string; tag: string; pricePaise: number; jobs: number | null; logins: number | null; modules?: import("./plans").Module[] }[]; invoices: { no: string; date: string; amountPaise: number; utr: string }[] }

export interface PrivacyInfo { customers: { total: number; ownCustomers: number; customerAgreed: number; legalDuty: number; noBasisRecorded: number }; retention: { what: string; keep: string; why: string }[]; deleteRequest: { requestedAt: string; finalOn: string } | null }

export const team2 = {
  privacy: () => request<PrivacyInfo>("/privacy"),
  exportCustomer: (id: string) => request<{ exportedOn: string; customer: Record<string, unknown> }>(`/privacy/customers/${id}/export`),
  eraseCustomer: (id: string) => request<{ ok: boolean; kept: string }>(`/privacy/customers/${id}/erase`, { method: "POST" }),
  requestGarageDelete: (garageName: string) => request<PrivacyInfo>("/privacy/garage-delete", { method: "POST", body: body({ garageName }) }),
  cancelGarageDelete: () => request<PrivacyInfo>("/privacy/garage-delete", { method: "DELETE" }),
  sheet: (month?: string) => request<Sheet>(`/payroll${qs({ month })}`),
  pay: (id: string, month: string, mode: "upi" | "cash" | "bank") => request<{ ok: boolean }>(`/payroll/${id}/pay`, { method: "POST", body: body({ month, mode }) }),
  payslip: (id: string, month: string) => request<PayRow & { garage: string; workingDays: number; month: string }>(`/payroll/${id}/payslip${qs({ month })}`),
  advances: (month?: string) => request<{ advances: Advance[] }>(`/advances${qs({ month })}`).then((r) => r.advances),
  addAdvance: (b: { membershipId: string; amountPaise: number; takenOn?: string; deductMonth?: string; note?: string; mode?: "upi" | "cash" | "bank" }) => request<{ id: string }>("/advances", { method: "POST", body: body(b) }),
  incentives: (month?: string) => request<{ month: string; rules: Rules; rows: IncRow[]; totals: { jobs: number; totalPaise: number } }>(`/incentives${qs({ month })}`),
  saveRules: (r: Partial<Rules>) => request<Rules>("/incentives/rules", { method: "PUT", body: body(r) }),
  overrides: (id: string) => request<{ role: { id: string; name: string; permissions: string[] }; overrides: { permission: string; granted: boolean; setBy: string | null; setAt: string }[] }>(`/staff/${id}/overrides`),
  setOverride: (id: string, permission: string, granted: boolean | null) => request<{ ok: boolean }>(`/staff/${id}/overrides`, { method: "PUT", body: body({ permission, granted }) }),
  comebacks: (id: string, month?: string) => request<{ month: string; jobs: number; comebacks: number }>(`/staff/${id}/comebacks${qs({ month })}`),
  mechanics: (month?: string) => request<{ month: string; rows: MechRow[]; totals: { jobs: number; quick: number; quickPct: number; avgEfficiencyPct: number | null; revenuePaise: number } }>(`/reports/mechanics${qs({ month })}`),
  team: (from?: string, to?: string) => request<{ from: string; to: string; days: string[]; rows: TeamRow[]; advances: Advance[] | null }>(`/team/overview${qs({ from, to })}`),
  monthly: (month?: string) => request<Monthly>(`/reports/monthly${qs({ month })}`),
  profit: () => request<{ rows: ProfitRow[]; totals: { billedPaise: number; profitPaise: number; marginPct: number; lowCount: number; missingCount: number; knownCount: number }; insights: { title: string; detail: string }[]; lowMarginPct: number }>("/reports/profit-per-job"),
  customers: (month?: string) => request<{ month: string; newReturning: { month: string; newCustomers: number; returning: number }[]; visits: Record<string, number>; tiles: { customers: number; newThisMonth: number; newChange: number; returningThisMonth: number; lapsed: number }; top: CustRow[]; lapsed: CustRow[]; lapsedTotal: number; canSend: boolean }>(`/reports/customers${qs({ month })}`),
  section: <T,>(s: string) => request<SettingsRes<T>>(`/settings/${s}`),
  saveSection: <T,>(s: string, v: Partial<T>) => request<SettingsRes<T>>(`/settings/${s}`, { method: "PUT", body: body(v) }),
  plan: () => request<PlanInfo>("/plan"),
};
export const monthName = (m: string, long = true) => new Date(`${m}-01T00:00:00Z`).toLocaleDateString("en-IN", { month: long ? "long" : "short", timeZone: "UTC" });
export const prevMonth = (m: string) => { const [y, mo] = m.split("-").map(Number) as [number, number]; return new Date(Date.UTC(y, mo - 2, 1)).toISOString().slice(0, 7); };
export const nextMonth = (m: string) => { const [y, mo] = m.split("-").map(Number) as [number, number]; return new Date(Date.UTC(y, mo, 1)).toISOString().slice(0, 7); };
export const rupees = (paise: number) => Math.round(paise) / 100;
