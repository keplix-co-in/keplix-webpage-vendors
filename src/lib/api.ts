import { getToken } from "./session";

export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8080";

export class ApiError extends Error {
  constructor(public code: string, message: string, public status: number) {
    super(message);
  }
}

export type JobStatus = "received"|"inspecting"|"estimate_sent"|"approved"|"in_progress"|"qc"|"ready"|"delivered"|"cancelled";
export type PayMethod = "cash"|"upi"|"card"|"bank";

/** Money fields are optional: the server strips every "*Paise" key from job payloads without jobs.prices, and omits others without money.view. Phones are masked (98xxxxxx12) without customers.phone. */
export interface Me {
  user: { id: string; name: string; email?: string | null; phone?: string | null };
  garage: Garage;
  role: { id: string; key: string; name: string };
  permissions: string[];
}
export interface Garage {
  id: string; name: string; phone?: string; city?: string;
  gstType?: "regular"|"composition"|"unregistered"; gstin?: string | null;
  upiId?: string | null; upiName?: string | null;
  plan?: "free"|"starter"|"business"; trialEndsAt?: string | null;
}
export interface Role { id: string; key: string; name: string; permissions: string[]; isSystem: boolean }
export interface RolesResult { roles: Role[]; allPermissions: string[] }
/** GET /staff row: id is the membership id (what jobs.assignedToId and /jobs/:id/assign use). */
export interface Staff {
  id: string; userId: string; name: string; phone: string | null; email: string | null;
  active: boolean; hasPin: boolean; role: { id: string; key: string; name: string }; createdAt: string;
}
export interface Vehicle {
  id: string; customerId?: string; plate: string; make?: string | null; model?: string | null;
  fuel?: string | null; odometerKm?: number | null; customer?: { id: string; name: string };
}
export interface CustomerJob { id: string; number: number; status: JobStatus; complaint: string; vehicleId: string; createdAt: string }
export interface Customer {
  id: string; name: string; phone?: string | null; notes?: string | null;
  vehicles?: Vehicle[]; jobs?: CustomerJob[]; udhaarPaise?: number;
}
export interface JobSummary {
  id: string; number: number; status: JobStatus; complaint: string; promisedAt?: string | null; createdAt?: string;
  customer?: { id: string; name: string; phone?: string | null };
  vehicle?: Vehicle; assignedToId?: string | null;
  /** Membership id + user name; null when unassigned. Present on list and detail. */
  assignedTo?: { id: string; name: string } | null; estimatePaise?: number;
}
export interface JobLine { id: string; kind: "labour"|"part"; name: string; qty: number; unitPaise?: number; totalPaise?: number; approved: boolean }
export interface JobEvent { id: string; type: string; payload?: Record<string, unknown>; actorMembershipId?: string | null; createdAt: string }
export interface Job extends JobSummary {
  lines?: JobLine[]; events?: JobEvent[]; odometerKm?: number | null; notes?: string | null;
  bill?: { id: string; number: number; status: string } | null;
}
export interface BillLine { id?: string; kind: string; name: string; qty: number; unitPaise?: number | null; totalPaise?: number | null }
export interface Payment {
  id: string; billId: string; method: PayMethod; amountPaise: number; utr?: string | null;
  status: "pending"|"confirmed"|"rejected"; createdAt?: string;
  bill?: { id: string; number: number; totalPaise: number; customer?: { id: string; name: string; phone?: string | null } };
}
export interface Bill {
  id: string; number: number; status: "issued"|"cancelled"; jobId?: string | null;
  customerId?: string; customer?: { id: string; name: string; phone?: string | null };
  job?: { id: string; number: number; vehicle?: Vehicle } | null;
  /** List only: plate of the job vehicle (null when the bill has no job). */
  vehicle?: { plate: string } | null;
  subtotalPaise: number; taxPaise: number; totalPaise: number; paidPaise: number; balancePaise: number;
  issuedAt?: string; cancelReason?: string | null; lines?: BillLine[]; payments?: Payment[]; payUrl?: string;
}
export interface UdhaarBill { id: string; number: number; totalPaise: number; paidPaise: number; balancePaise: number; issuedAt: string }
export interface UdhaarRow { customer: { id: string; name: string; phone?: string | null }; balancePaise: number; oldestIssuedAt: string; bills: UdhaarBill[] }
export interface UdhaarResult { customers: UdhaarRow[]; totalPaise: number }
/** GET /today is flat and role-scoped: keys are absent when the caller lacks the matching permission. */
export interface Today {
  jobsByStatus?: Record<string, number>; openJobs?: number; readyForDelivery?: number; jobsReceivedToday?: number;
  unpaidBills?: number; pendingPayments?: number; udhaarPaise?: number; collectedTodayPaise?: number;
}
export interface AuditEntry {
  id: string; actorMembershipId?: string | null; actor?: { id: string; name: string } | null; action: string; entity: string; entityId: string;
  before?: unknown; after?: unknown; createdAt: string;
}
export interface PublicBill {
  garage: { name: string; phone?: string; city?: string };
  bill: {
    id: string; number: number; status: string; issuedAt: string; subtotalPaise: number; taxPaise: number;
    totalPaise: number; paidPaise: number; balancePaise: number; lines: BillLine[];
  };
  customerName: string;
  vehicle: { plate: string; make?: string | null; model?: string | null } | null;
  upiUri: string | null;
  upiAmountPaise: number | null;
}
export interface InvitePreview { garageName: string; staffName: string; roleName: string }
export interface InviteResult { url: string; whatsappText: string; expiresInHours: number }
/** Error code the backend returns on /me when the Supabase user has no garage yet (404). */
export const NO_GARAGE = "NO_GARAGE";

async function request<T>(path: string, init: RequestInit & { auth?: boolean } = {}): Promise<T> {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (init.auth !== false) {
    const t = await getToken();
    if (t) headers.Authorization = `Bearer ${t}`;
  }
  const res = await fetch(`${API_URL}/v1${path}`, { ...init, headers: { ...headers, ...(init.headers as Record<string, string> | undefined) } });
  const text = await res.text();
  const data = text ? JSON.parse(text) : null;
  if (!res.ok) {
    throw new ApiError(data?.error?.code ?? "error", data?.error?.message ?? res.statusText, res.status);
  }
  return data as T;
}
const body = (b: unknown) => JSON.stringify(b);
const qs = (o: Record<string, string | undefined>) => {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(o)) if (v) p.set(k, v);
  const s = p.toString();
  return s ? `?${s}` : "";
};

export const api = {
  me: () => request<Me>("/me"),
  createGarage: (b: { garageName: string; ownerName: string; phone: string; city: string; gstType: string }) => request<{ garage: Garage }>("/auth/garage", { method: "POST", body: body(b) }).then((r) => r.garage),
  staffLogin: (b: { phone: string; pin: string }) => request<{ token: string }>("/auth/staff/login", { method: "POST", body: body(b), auth: false }),
  invite: (token: string) => request<InvitePreview>(`/invites/${token}`, { auth: false }),
  acceptInvite: (token: string, pin: string) => request<{ token: string }>(`/invites/${token}/accept`, { method: "POST", body: body({ pin }), auth: false }),
  garage: () => request<{ garage: Garage }>("/garage").then((r) => r.garage),
  updateGarage: (b: Partial<Garage>) => request<{ garage: Garage }>("/garage", { method: "PATCH", body: body(b) }).then((r) => r.garage),
  roles: () => request<RolesResult>("/roles"),
  updateRole: (id: string, permissions: string[]) => request<{ role: Role }>(`/roles/${id}`, { method: "PATCH", body: body({ permissions }) }).then((r) => r.role),
  staff: () => request<{ staff: Staff[] }>("/staff").then((r) => r.staff),
  addStaff: (b: { name: string; phone: string; roleId: string }) => request<{ staff: Staff }>("/staff", { method: "POST", body: body(b) }).then((r) => r.staff),
  updateStaff: (id: string, b: Partial<{ name: string; roleId: string; active: boolean }>) => request<{ staff: Staff }>(`/staff/${id}`, { method: "PATCH", body: body(b) }).then((r) => r.staff),
  inviteStaff: (id: string) => request<InviteResult>(`/staff/${id}/invite`, { method: "POST" }),
  customers: (q?: string) => request<{ customers: Customer[] }>(`/customers${qs({ q })}`).then((r) => r.customers),
  customer: (id: string) => request<{ customer: Customer }>(`/customers/${id}`).then((r) => r.customer),
  addCustomer: (b: { name: string; phone: string; notes?: string }) => request<{ customer: Customer }>("/customers", { method: "POST", body: body(b) }).then((r) => r.customer),
  addVehicle: (customerId: string, b: { plate: string; make?: string; model?: string; fuel?: string; odometerKm?: number }) => request<{ vehicle: Vehicle }>(`/customers/${customerId}/vehicles`, { method: "POST", body: body(b) }).then((r) => r.vehicle),
  vehicles: (plate: string) => request<{ vehicles: Vehicle[] }>(`/vehicles${qs({ plate })}`).then((r) => r.vehicles),
  jobs: (p: { status?: string; assigned?: string } = {}) => request<{ jobs: JobSummary[] }>(`/jobs${qs(p)}`).then((r) => r.jobs),
  job: (id: string) => request<{ job: Job }>(`/jobs/${id}`).then((r) => r.job),
  createJob: (b: { customerId?: string; newCustomer?: { name: string; phone: string }; vehicleId?: string; newVehicle?: { plate: string; make?: string; model?: string }; complaint: string; odometerKm?: number }) => request<{ job: Job }>("/jobs", { method: "POST", body: body(b) }).then((r) => r.job),
  updateJob: (id: string, b: Partial<{ status: JobStatus; notes: string; complaint: string; promisedAt: string }>) => request<{ job: Job }>(`/jobs/${id}`, { method: "PATCH", body: body(b) }).then((r) => r.job),
  addLine: (id: string, b: { kind: "labour"|"part"; name: string; qty: number; unitPaise: number }) => request<{ line: JobLine }>(`/jobs/${id}/lines`, { method: "POST", body: body(b) }).then((r) => r.line),
  updateLine: (id: string, lineId: string, b: Partial<{ approved: boolean; qty: number; unitPaise: number; name: string }>) => request<{ line: JobLine }>(`/jobs/${id}/lines/${lineId}`, { method: "PATCH", body: body(b) }).then((r) => r.line),
  deleteLine: (id: string, lineId: string) => request<null>(`/jobs/${id}/lines/${lineId}`, { method: "DELETE" }),
  assign: (id: string, membershipId: string | null) => request<{ job: Job }>(`/jobs/${id}/assign`, { method: "POST", body: body({ membershipId }) }).then((r) => r.job),
  makeBill: (id: string) => request<{ bill: Bill; created: boolean }>(`/jobs/${id}/bill`, { method: "POST" }),
  bills: (p: { status?: string; unpaid?: string } = {}) => request<{ bills: Bill[] }>(`/bills${qs(p)}`).then((r) => r.bills),
  bill: (id: string) => request<{ bill: Bill }>(`/bills/${id}`).then((r) => r.bill),
  cancelBill: (id: string, reason: string) => request<{ bill: Bill }>(`/bills/${id}/cancel`, { method: "POST", body: body({ reason }) }).then((r) => r.bill),
  recordPayment: (id: string, b: { method: PayMethod; amountPaise: number; utr?: string }) => request<{ payment: Payment }>(`/bills/${id}/payments`, { method: "POST", body: body(b) }).then((r) => r.payment),
  billUpi: (id: string) => request<{ upiUri: string; amountPaise: number }>(`/bills/${id}/upi`),
  payments: (status: string = "pending") => request<{ payments: Payment[] }>(`/payments${qs({ status })}`).then((r) => r.payments),
  confirmPayment: (id: string) => request<{ payment: Payment }>(`/payments/${id}/confirm`, { method: "POST" }).then((r) => r.payment),
  rejectPayment: (id: string, reason?: string) => request<{ payment: Payment }>(`/payments/${id}/reject`, { method: "POST", body: body(reason ? { reason } : {}) }).then((r) => r.payment),
  publicBill: (billId: string, sig: string) => request<PublicBill>(`/pay/${billId}${qs({ s: sig })}`, { auth: false }),
  submitUtr: (billId: string, sig: string, utr: string) => request<{ payment: { id: string; status: "pending"; amountPaise: number; utr: string } }>(`/pay/${billId}/utr${qs({ s: sig })}`, { method: "POST", body: body({ utr }), auth: false }).then((r) => r.payment),
  udhaar: () => request<UdhaarResult>("/udhaar"),
  today: () => request<Today>("/today"),
  audit: () => request<{ logs: AuditEntry[] }>("/audit").then((r) => r.logs),
};
