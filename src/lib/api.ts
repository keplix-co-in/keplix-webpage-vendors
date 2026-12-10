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
export interface JobLine { id: string; kind: "labour"|"part"; name: string; qty: number; unitPaise?: number; totalPaise?: number; approved: boolean; partId?: string | null; gstRate?: number }
export interface JobEvent { id: string; type: string; payload?: Record<string, unknown>; actorMembershipId?: string | null; createdAt: string }
export interface Job extends JobSummary {
  lines?: JobLine[]; events?: JobEvent[]; odometerKm?: number | null; notes?: string | null;
  bill?: { id: string; number: number; status: string } | null;
}
export interface BillLine { id?: string; kind: string; name: string; qty: number; unitPaise?: number | null; totalPaise?: number | null; gstRate?: number; taxPaise?: number | null; partId?: string | null }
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
  /** Equal split of taxPaise (odd paisa to SGST). Absent on very old payloads: treat as 0. */
  cgstPaise?: number; sgstPaise?: number;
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
    totalPaise: number; paidPaise: number; balancePaise: number; lines: BillLine[]; cgstPaise?: number; sgstPaise?: number;
  };
  customerName: string;
  vehicle: { plate: string; make?: string | null; model?: string | null } | null;
  upiUri: string | null;
  upiAmountPaise: number | null;
}

// ---------------------------------------------------------------- Phase 2: stock, purchasing, money, appointments, reports, attendance
/** buyPaise is absent without stock.costs (cost-stripped response). Quantities are JSON numbers (up to 3 decimals). */
export interface Part {
  id: string; name: string; partNo?: string | null; brand?: string | null; unit: string; hsn?: string | null;
  gstRate: number; buyPaise?: number; sellPaise: number; reorderLevel: number; rack?: string | null; active: boolean;
  onHand: number; low: boolean; negative: boolean;
}
export type PartInput = Partial<{
  name: string; partNo: string | null; brand: string | null; unit: string; hsn: string | null; gstRate: number;
  buyPaise: number; sellPaise: number; reorderLevel: number; rack: string | null; active: boolean; openingQty: number;
}>;
export interface StockMovement {
  id: string; partId: string; type: "in"|"out"|"adjust"|"return"; qty: number; refType: "purchase"|"job"|"bill"|"count"|"manual";
  refId?: string | null; balanceAfter: number; negative: boolean; note?: string | null; actorMembershipId?: string | null; createdAt: string;
  part?: { name: string };
}
export interface PartDetail { part: Part; movements: StockMovement[] }
export interface Valuation {
  parts: { id: string; name: string; unit: string; onHand: number; buyPaise: number; valuePaise: number }[];
  totalValuePaise: number; negativeCount: number;
}
export type PayMode = "cash"|"upi"|"bank"|"cheque";
/** payablePaise is absent without stock.costs. */
export interface Supplier { id: string; name: string; phone?: string | null; gstin?: string | null; creditDays?: number | null; active: boolean; payablePaise?: number }
export interface PurchaseLine { id: string; partId: string; qty: number; ratePaise?: number; gstRate: number; totalPaise?: number; part?: { id: string; name: string; unit: string } }
/** Every *Paise key is absent without stock.costs. */
export interface PurchaseBill {
  id: string; supplierId: string; billNo: string; billDate: string; totalPaise?: number; paidPaise?: number;
  status: "unpaid"|"partial"|"paid"; supplier?: { id: string; name: string }; lines?: PurchaseLine[]; payments?: SupplierPayment[];
}
export interface SupplierPayment { id: string; supplierId: string; purchaseBillId?: string | null; amountPaise?: number; mode: PayMode; ref?: string | null; createdAt: string }
export interface LedgerEntry { at: string; type: "bill"|"payment"; id: string; label: string; debitPaise?: number; creditPaise?: number; balancePaise?: number }
export interface SupplierDetail {
  supplier: Supplier; billedPaise?: number; paidPaise?: number; payablePaise?: number;
  bills: PurchaseBill[]; payments: SupplierPayment[]; ledger: LedgerEntry[];
}
export interface PurchaseInput {
  supplierId: string; billNo: string; billDate: string;
  lines: { partId: string; qty: number; ratePaise: number; gstRate?: number }[];
  paidPaise?: number; paidMode?: PayMode; paidRef?: string;
}
export type PaidFrom = "cash"|"bank"|"upi"|"owner";
export interface ExpenseCategory { id: string; name: string; active?: boolean }
export interface Expense { id: string; categoryId: string; category?: { id: string; name: string }; amountPaise: number; paidFrom: PaidFrom; paidTo?: string | null; note?: string | null; date: string }
export interface ExpenseList { expenses: Expense[]; totalPaise: number }
export interface DailyClosing { id?: string; date: string; openingPaise: number; expectedPaise: number; countedPaise: number; differencePaise: number; note?: string | null; closedById?: string | null }
export interface CashMovement { at: string; type: "payment_in"|"expense"|"supplier_payment"; id: string; label: string; amountPaise: number }
export interface CashDay { date: string; openingPaise: number; cashInPaise: number; cashOutPaise: number; expectedPaise: number; closing: DailyClosing | null; movements: CashMovement[] }
export interface CashBook { month: string; closings: DailyClosing[] }
/** Purchase and supplier-payment amounts are absent without stock.costs. */
export interface DayBook {
  date: string;
  bills: { id: string; number: number; status: string; totalPaise?: number; customer?: { name: string } | null }[];
  payments: { id: string; billId: string; method: string; amountPaise?: number; status: string; createdAt: string }[];
  expenses: (Expense & { category?: { name: string } })[];
  purchases: { id: string; billNo: string; totalPaise?: number; paidPaise?: number; supplier?: { name: string } }[];
  supplierPayments: { id: string; supplierId: string; mode: string; amountPaise?: number; createdAt: string }[];
  stockMovements: StockMovement[];
}
export type ApptStatus = "booked"|"confirmed"|"arrived"|"no_show"|"cancelled";
export interface Appointment {
  id: string; customerId?: string; customer?: { id: string; name: string; phone?: string | null }; vehicleId?: string | null;
  vehicle?: { id: string; plate: string; make?: string | null; model?: string | null } | null;
  serviceNote: string; startsAt: string; status: ApptStatus; cancelReason?: string | null; jobId?: string | null;
}
export interface SalesReport {
  from: string; to: string; billedPaise: number; collectedPaise: number; jobs: number; billCount: number; avgBillPaise: number;
  labourPaise: number; partsPaise: number; byMode: { method: string; amountPaise: number }[];
  perDay: { date: string; billedPaise: number; collectedPaise: number; bills: number }[];
}
export interface AgeingReport {
  buckets: { key: "0-15"|"16-30"|"31-60"|"60+"; label: string; customers: number; totalPaise: number }[];
  customers: { customer: { id: string; name: string; phone?: string | null }; balancePaise: number; oldestIssuedAt: string; ageDays: number; bucket: string; billCount: number }[];
  totalPaise: number;
}
/** costPaise / marginPaise (rows and totals) are absent without stock.costs. */
export interface PartsReport {
  from: string; to: string;
  parts: { partId: string; name: string; unit: string; qty: number; revenuePaise: number; costPaise?: number; marginPaise?: number }[];
  revenuePaise: number; costPaise?: number; marginPaise?: number;
}
export interface ExpenseReport { from: string; to: string; categories: { categoryId: string; name: string; amountPaise: number; count: number }[]; totalPaise: number }
export type AttStatus = "present"|"absent"|"half"|"leave"|"weekoff";
export interface AttendanceRegister {
  month: string; staff: { membershipId: string; name: string; role: string }[];
  entries: { membershipId: string; date: string; status: AttStatus }[]; summary: Record<string, Partial<Record<AttStatus, number>>>;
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
  addLine: (id: string, b: { kind: "labour"|"part"; name: string; qty: number; unitPaise: number; partId?: string; gstRate?: number }) => request<{ line: JobLine }>(`/jobs/${id}/lines`, { method: "POST", body: body(b) }).then((r) => r.line),
  updateLine: (id: string, lineId: string, b: Partial<{ approved: boolean; qty: number; unitPaise: number; name: string; gstRate: number; partId: string | null }>) => request<{ line: JobLine }>(`/jobs/${id}/lines/${lineId}`, { method: "PATCH", body: body(b) }).then((r) => r.line),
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
  search: (q: string) => request<SearchResult>(`/search${qs({ q })}`),
  notifications: () => request<{ notifications: Notice[]; unread: number }>("/notifications"),
  // Phase 2
  parts: (p: { q?: string; low?: string } = {}) => request<{ parts: Part[] }>(`/parts${qs(p)}`).then((r) => r.parts),
  part: (id: string) => request<PartDetail>(`/parts/${id}`),
  createPart: (b: PartInput) => request<{ part: Part }>("/parts", { method: "POST", body: body(b) }).then((r) => r.part),
  updatePart: (id: string, b: Omit<PartInput, "openingQty">) => request<{ part: Part }>(`/parts/${id}`, { method: "PATCH", body: body(b) }).then((r) => r.part),
  adjustPart: (id: string, b: { qty: number; note: string }) => request<{ part: Part; movement: StockMovement }>(`/parts/${id}/adjust`, { method: "POST", body: body(b) }),
  valuation: () => request<Valuation>("/stock/valuation"),
  suppliers: () => request<{ suppliers: Supplier[] }>("/suppliers").then((r) => r.suppliers),
  supplier: (id: string) => request<SupplierDetail>(`/suppliers/${id}`),
  addSupplier: (b: { name: string; phone?: string; gstin?: string; creditDays?: number }) => request<{ supplier: Supplier }>("/suppliers", { method: "POST", body: body(b) }).then((r) => r.supplier),
  updateSupplier: (id: string, b: Partial<{ name: string; phone: string | null; gstin: string | null; creditDays: number | null; active: boolean }>) => request<{ supplier: Supplier }>(`/suppliers/${id}`, { method: "PATCH", body: body(b) }).then((r) => r.supplier),
  paySupplier: (id: string, b: { amountPaise: number; mode: PayMode; ref?: string; purchaseBillId?: string }) => request<{ payment: SupplierPayment }>(`/suppliers/${id}/payments`, { method: "POST", body: body(b) }).then((r) => r.payment),
  purchases: (p: { supplierId?: string; from?: string; to?: string } = {}) => request<{ purchases: PurchaseBill[] }>(`/purchases${qs(p)}`).then((r) => r.purchases),
  purchase: (id: string) => request<{ purchase: PurchaseBill }>(`/purchases/${id}`).then((r) => r.purchase),
  createPurchase: (b: PurchaseInput) => request<{ purchase: PurchaseBill }>("/purchases", { method: "POST", body: body(b) }).then((r) => r.purchase),
  expenseCategories: () => request<{ categories: ExpenseCategory[] }>("/expense-categories").then((r) => r.categories),
  addExpenseCategory: (name: string) => request<{ category: ExpenseCategory }>("/expense-categories", { method: "POST", body: body({ name }) }).then((r) => r.category),
  expenses: (p: { from?: string; to?: string; categoryId?: string } = {}) => request<ExpenseList>(`/expenses${qs(p)}`),
  addExpense: (b: { categoryId: string; amountPaise: number; paidFrom: PaidFrom; paidTo?: string; note?: string; date?: string }) => request<{ expense: Expense }>("/expenses", { method: "POST", body: body(b) }).then((r) => r.expense),
  deleteExpense: (id: string) => request<null>(`/expenses/${id}`, { method: "DELETE" }),
  cashDay: (date?: string) => request<CashDay>(`/cash/day${qs({ date })}`),
  closeCash: (b: { date?: string; countedPaise: number; note?: string }) => request<{ closing: DailyClosing }>("/cash/close", { method: "POST", body: body(b) }).then((r) => r.closing),
  cashBook: (month?: string) => request<CashBook>(`/cash/book${qs({ month })}`),
  daybook: (date?: string) => request<DayBook>(`/daybook${qs({ date })}`),
  appointments: (p: { from?: string; to?: string; status?: string } = {}) => request<{ appointments: Appointment[] }>(`/appointments${qs(p)}`).then((r) => r.appointments),
  addAppointment: (b: { customerId: string; vehicleId?: string; serviceNote: string; startsAt: string }) => request<{ appointment: Appointment }>("/appointments", { method: "POST", body: body(b) }).then((r) => r.appointment),
  updateAppointment: (id: string, b: Partial<{ vehicleId: string | null; serviceNote: string; startsAt: string; status: "booked"|"confirmed"|"no_show"|"cancelled"; cancelReason: string | null }>) => request<{ appointment: Appointment }>(`/appointments/${id}`, { method: "PATCH", body: body(b) }).then((r) => r.appointment),
  arriveAppointment: (id: string, b: { vehicleId?: string; newVehicle?: { plate: string; make?: string; model?: string }; odometerKm?: number; assignedToId?: string } = {}) => request<{ job: Job; appointment: Appointment }>(`/appointments/${id}/arrive`, { method: "POST", body: body(b) }),
  salesReport: (p: { from?: string; to?: string } = {}) => request<SalesReport>(`/reports/sales${qs(p)}`),
  ageingReport: () => request<AgeingReport>("/reports/udhaar-ageing"),
  partsReport: (p: { from?: string; to?: string } = {}) => request<PartsReport>(`/reports/parts${qs(p)}`),
  expenseReport: (p: { from?: string; to?: string } = {}) => request<ExpenseReport>(`/reports/expenses${qs(p)}`),
  attendance: (month?: string) => request<AttendanceRegister>(`/attendance${qs({ month })}`),
  setAttendance: (b: { membershipId: string; date: string; status: AttStatus }) => request<{ attendance: { membershipId: string; date: string; status: AttStatus } }>("/attendance", { method: "PUT", body: body(b) }).then((r) => r.attendance),
  audit: () => request<{ logs: AuditEntry[] }>("/audit").then((r) => r.logs),
};

// Top bar (AppTopbar board)
export interface SearchResult {
  jobs: { id: string; number: number; status: string; complaint: string; createdAt: string; vehicle: { plate: string; make?: string | null; model?: string | null }; customer?: { name: string } }[];
  customers: { id: string; name: string; phone: string; vehicles: { plate: string }[] }[];
  bills: { id: string; number: number; status: string; createdAt: string; customer: { name: string } }[];
}
export interface Notice { kind: string; title: string; note: string; href: string; count: number; tone: "warn" | "info" | "ok" | "bad" }
