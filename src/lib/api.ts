import type { ExportBill, ExportNote } from "./exportFiles";
import { getToken, setStaffToken } from "./session";
import { idemDone, idemKey, isMoneyPost } from "./idem";

export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8080";

export class ApiError extends Error {
  constructor(public code: string, message: string, public status: number, public details?: Record<string, unknown>) {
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
  /** what the garage's plan includes (lib/plans.ts) */
  modules?: string[];
  /** the free trial or plan is over: saved records open, nothing new can be added */
  planEnded?: boolean;
}
export interface Garage {
  id: string; name: string; phone?: string; city?: string; address?: string | null; placeOfSupply?: string | null; vehicleType?: "car"|"bike"|"both"; languages?: string[]; bankAccountNo?: string | null; bankIfsc?: string | null;
  gstType?: "regular"|"composition"|"unregistered"; gstin?: string | null;
  upiId?: string | null; upiName?: string | null;
  /** Ways of paying this garage accepts (Garage profile > Get paid). A key set to false is switched off. */
  payModes?: Record<string, boolean>;
  /** true until a new owner finishes the setup steps. */
  setupPending?: boolean;
  logoDataUrl?: string | null;
  billTerms?: string | null;
  /** Bank details for the bill footer: only present when the owner switched on "Show bank details on bills". */
  billBank?: { name: string | null; bank: string | null; accountNo: string; ifsc: string | null } | null;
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
  fuel?: string | null; odometerKm?: number | null; variant?: string | null; year?: number | null; gearbox?: string | null; vin?: string | null; engineNo?: string | null; customer?: { id: string; name: string };
}
export interface CustomerJob { id: string; number: number; status: JobStatus; complaint: string; vehicleId: string; createdAt: string }
export interface Customer {
  id: string; name: string; phone?: string | null; notes?: string | null;
  vehicles?: Vehicle[]; jobs?: CustomerJob[]; udhaarPaise?: number;
}
export interface JobSummary {
  billed?: boolean;
  deliveredAt?: string | null;
  id: string; number: number; status: JobStatus; complaint: string; promisedAt?: string | null; createdAt?: string;
  customer?: { id: string; name: string; phone?: string | null };
  vehicle?: Vehicle; assignedToId?: string | null;
  /** Membership id + user name; null when unassigned. Present on list and detail. */
  assignedTo?: { id: string; name: string } | null; estimatePaise?: number;
}
export interface JobLine { takenAt?: string | null; takenBy?: string | null; id: string; kind: "labour"|"part"; name: string; qty: number; unitPaise?: number; totalPaise?: number; approved: boolean; partId?: string | null; gstRate?: number; rejected?: boolean; done?: boolean; approval?: "pending"|"whatsapp"|"call"|"declined"; approvedBy?: string | null; approvedAt?: string | null; optional?: boolean; partNo?: string | null; extraWorkId?: string | null }
export interface JobEvent { id: string; type: string; payload?: Record<string, unknown>; actorMembershipId?: string | null; createdAt: string }
export interface Job extends JobSummary {
  lines?: JobLine[]; events?: JobEvent[]; estHours?: number | null; odometerKm?: number | null; notes?: string | null;
  bill?: { id: string; number: number; status: string } | null;
  /** Bills of this job that were cancelled, and the advance money taken before billing. */
  cancelledBills?: { id: string; number: number; cancelReason?: string | null }[];
  advanceReceivedPaise?: number; advanceUnappliedPaise?: number;
}
export interface BillLine { id?: string; hsn?: string | null; kind: string; name: string; qty: number; unitPaise?: number | null; totalPaise?: number | null; gstRate?: number; taxPaise?: number | null; partId?: string | null }
export interface Payment {
  id: string; billId: string; method: PayMethod; amountPaise: number; utr?: string | null;
  status: "pending"|"confirmed"|"rejected"; createdAt?: string; fromAdvance?: boolean; reversalOf?: string | null; reason?: string | null;
  bill?: { id: string; number: number; invoiceNo?: string; totalPaise: number; customer?: { id: string; name: string; phone?: string | null } };
}
export interface Bill {
  id: string; number: number; status: "issued"|"cancelled"; jobId?: string | null;
  /** Invoice number as issued, and the GST type the bill was issued under. */
  invoiceNo?: string; gstType?: "regular"|"composition"|"unregistered";
  customerId?: string; customer?: { id: string; name: string; phone?: string | null };
  job?: { id: string; number: number; vehicle?: Vehicle } | null;
  /** List only: plate of the job vehicle (null when the bill has no job). */
  vehicle?: { plate: string } | null;
  subtotalPaise: number; taxPaise: number; totalPaise: number; paidPaise: number; balancePaise: number;
  /** Equal split of taxPaise (odd paisa to SGST). Absent on very old payloads: treat as 0. */
  cgstPaise?: number; sgstPaise?: number;
  /** Buyer details saved on counter bills; interstate bills carry IGST instead of CGST + SGST. */
  gstin?: string | null; buyerName?: string | null; interstate?: boolean;
  advanceReceivedPaise?: number; advanceUnappliedPaise?: number;
  issuedAt?: string; cancelReason?: string | null; lines?: BillLine[]; payments?: Payment[]; payUrl?: string;
}
export interface BillRow extends Bill { paidBy?: PayMethod[]; pendingUtrPaise?: number; pendingCount?: number }
export interface UdhaarCustomer extends UdhaarRow { billCount: number; vehicleNote: string | null; ageDays: number; bucket: string; limitPaise: number; limitUsedPct: number; lastReminderAt: string | null }
export interface UdhaarRule { day: number; label: string; auto: boolean; text: string }
export interface UdhaarSettings { defaultLimitPaise: number; fleetLimitPaise: number; schedule: { first: boolean; repeat: boolean; stop: boolean; window: boolean }; stopNewJobs?: boolean; ownerOverride?: boolean; askAdvance?: boolean; rules?: UdhaarRule[] }
export interface ReminderRow { customerId: string; name: string; at: string; channel: string; paidAfter: { amountPaise: number; method: string; at: string } | null }
export interface CreditNoteDoc { id: string; no: string; billId: string; billNumber: number; customerName: string; reason: string; lines: { lineId: string; name: string; hsn: string | null; creditPaise: number; taxPaise: number }[]; mode: "upi" | "cash" | "udhaar"; utr?: string | null; taxablePaise: number; cgstPaise: number; sgstPaise: number; totalPaise: number; status: "created" | "pending_approval"; createdAt: string }
export interface TaxRow { taxablePaise: number; cgstPaise: number; sgstPaise: number; igstPaise?: number; taxPaise: number }
export interface GstReport { month: string; from: string; to: string; gstin: string | null; gstType: string; name: string; taxableSalesPaise: number; invoiceCount: number; gstCollectedPaise: number; cgstPaise: number; sgstPaise: number; igstPaise?: number; inputCreditPaise: number; inputCgstPaise: number; inputSgstPaise: number; toPayPaise: number; creditLeftPaise?: number; blockedCreditPaise?: number; rentNoGstinPaise?: number; gstr1: (TaxRow & { type: string; invoices: number })[]; hsn: (TaxRow & { code: string; what: string; rate: number })[]; creditNoteCount: number }
export interface CounterBillInput { customerId?: string; customerName?: string; phone?: string; gstin?: string; businessName?: string; interstate?: boolean; lines: { name: string; hsn?: string; qty: number; unitPaise: number; gstRate: number; partId?: string }[]; discountPaise: number; payMode: "upi" | "cash" | "udhaar" | "card"; note?: string }
export interface UdhaarPage { customers: UdhaarCustomer[]; totalPaise: number; pendingPaise?: number; buckets: { key: string; label: string; totalPaise: number; names: string[] }[]; settings: UdhaarSettings; oldest: { name: string; ageDays: number } | null }
export interface BillsSummary { todayCount: number; unpaidCount: number; todayBilledPaise?: number; udhaarPaise?: number; pendingPaise?: number; collectedTodayPaise?: number }
export interface LedgerEntry2 { at: string; kind: "bill" | "payment" | "opening" | "writeoff" | "receipt"; id: string; ref: string; invoiceNo?: string; what: string; note: string; debitPaise: number; creditPaise: number; balancePaise: number }
export interface UdhaarLedger {
  customer: { id: string; name: string; phone?: string | null }; vehicle: { plate: string; make?: string | null; model?: string | null } | null;
  balancePaise: number; openingPaise?: number; writtenOffPaise?: number; pendingPaise?: number; openBillIds: string[]; ageDays: number; limitPaise: number; limitUsedPct: number; limitIsCustom: boolean; entries: LedgerEntry2[];
  reminders: { at: string; channel?: string; note?: string | null }[]; promise: { at: string; date: string; note?: string | null } | null;
}
export interface UdhaarBill { id: string; number: number; totalPaise: number; paidPaise: number; balancePaise: number; issuedAt: string }
export interface UdhaarRow { customer: { id: string; name: string; phone?: string | null }; balancePaise: number; oldestIssuedAt: string; bills: UdhaarBill[] }
export interface UdhaarResult { customers: UdhaarRow[]; totalPaise: number }
/** GET /today is flat and role-scoped: keys are absent when the caller lacks the matching permission. */
export interface Today {
  jobsByStatus?: Record<string, number>; openJobs?: number; readyForDelivery?: number; jobsReceivedToday?: number;
  unpaidBills?: number; pendingPayments?: number; udhaarPaise?: number; collectedTodayPaise?: number;
}
/** GET /today/summary: each block is absent when the role may not see it. */
export interface TodayCard {
  estimateSentAt?: string | null;
  billed?: boolean;
  id: string; number: number; status: JobStatus; complaint: string; createdAt: string; promisedAt?: string | null;
  plate: string | null; make: string | null; model: string | null; customerName?: string | null; customerPhone?: string | null;
  assignedTo: { id: string; name: string } | null; deliveredToday: boolean; tasks: string[]; partAsk: string | null; estimatePaise?: number;
  /** Waiting cards only: the total the customer sees, and the private link token (owner and manager, sent estimate). */
  estimateTotalPaise?: number; estimateToken?: string;
}
export interface TodaySummary {
  date: string; jobs?: TodayCard[]; doneThisWeek?: number;
  partAsks?: { jobId: string; number: number; car: string; part: string; by: string | null; amountPaise?: number }[];
  payments?: { id: string; amountPaise: number; utr: string | null; at: string; billNumber: number | null; customerName: string; car: string | null }[];
  money?: { collectedPaise: number; upiPaise: number; cashPaise: number; expensesPaise?: number; drawerPaise?: number };
  upiId?: string | null;
  udhaar?: { totalPaise: number; pendingPaise?: number; customerCount: number; rows: { customer: { id: string; name: string; phone: string }; note: string | null; billCount: number; oldestIssuedAt: string; balancePaise: number; lastReminderAt: string | null }[] };
  bills?: { todayCount: number; todayTotalPaise?: number };
}
export interface JobsListRow { id: string; number: number; status: JobStatus; complaint: string; createdAt: string; plate: string | null; make: string | null; model: string | null; customerName: string | null; assignedTo: { id: string; name: string } | null; amountPaise?: number; payment?: "paid"|"unpaid"|"part"|"udhaar" }
export interface JobsListResult { page: number; pageSize: number; total: number; counts: { all: number; open: number; ready: number; unpaid: number | null }; mechanics: { id: string; name: string }[]; jobs: JobsListRow[] }
export interface WorkJob { id: string; number: number; status: JobStatus; complaint: string; plate: string | null; make: string | null; model: string | null; assignedToId: string | null; hours: number; done: boolean }
export interface WorkloadResult {
  date: string; dayHours: number;
  mechanics: { id: string; name: string; bookedHours: number; doneHours: number; openHours: number; freeHours: number; jobs: WorkJob[] }[];
  unassigned?: WorkJob[];
}
export interface AuditEntry {
  id: string; actorMembershipId?: string | null; actor?: { id: string; name: string } | null; action: string; entity: string; entityId: string;
  before?: unknown; after?: unknown; createdAt: string;
}
export interface PublicBill {
  garage: { name: string; phone?: string; city?: string; address?: string | null };
  bill: {
    id: string; number: number; invoiceNo?: string; gstType?: string; status: string; issuedAt: string; subtotalPaise: number; taxPaise: number;
    totalPaise: number; paidPaise: number; balancePaise: number; lines: BillLine[]; cgstPaise?: number; sgstPaise?: number; interstate?: boolean; taxInvoice?: boolean;
  };
  customerName: string; declined?: string[];
  lastPayment?: { utrLast4: string | null; method: string; at: string } | null;
  /** Reported by the customer ("I have paid"), not yet confirmed by the garage. */
  pendingPayment?: { utrLast4: string | null; amountPaise: number; at: string } | null;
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
  category?: string | null; mrpPaise?: number | null; barcode?: string | null; fits?: string[]; photoUrl?: string | null; usualSupplierId?: string | null;
}
export type PartInput = Partial<{
  name: string; partNo: string | null; brand: string | null; unit: string; hsn: string | null; gstRate: number;
  buyPaise: number; sellPaise: number; reorderLevel: number; rack: string | null; active: boolean; openingQty: number;
  category: string | null; mrpPaise: number | null; fits: string[]; photoUrl: string | null; usualSupplierId: string | null;
}>;
export interface StockMovement {
  id: string; partId: string; type: "in"|"out"|"adjust"|"return"; qty: number; refType: "purchase"|"job"|"bill"|"count"|"manual";
  refId?: string | null; balanceAfter: number; negative: boolean; note?: string | null; actorMembershipId?: string | null; createdAt: string;
  part?: { name: string };
  /** Part detail only: who did it and what caused it (PB-0229, J-1184, Bill #412). */
  by?: string | null; refLabel?: string | null; refDetail?: string | null; customerName?: string | null;
}
export interface CatRow { id: string; name: string; note: string | null; code: string | null; gstRate: number; pricePaise: number; used: number; groupName?: string | null; hours?: number }
export interface Catalogue { services: CatRow[]; parts: CatRow[] }
export interface SizePrice { size: string; cars: string; pricePaise: number; hours: number }
export interface ServiceDoc {
  id: string; name: string; note?: string | null; groupName?: string | null; description?: string | null; sacCode?: string | null; gstRate: number; prices: SizePrice[];
  kit: { partId: string; qty: number; name: string; unit: string; onHand: number; sellPaise: number; amountPaise: number }[]; kitTotalPaise: number;
  showOnBooking: boolean; showOnEstimate: boolean; allowDiscount: boolean; checklist?: string | null; usedThisYear: number; lastJob: { number: number; complaint: string } | null;
}
export interface PartSupplierBuy { supplierId: string; name: string; billId: string; billNo: string; entryNo: number | null; at: string; ratePaise: number; prevRatePaise: number | null }
export interface PartDetail {
  part: Part; movements: StockMovement[];
  usedOnJobs: { jobId: string; number: number; plate: string | null; customer: string | null; what: string; at: string }[];
  usedToday: boolean;
  /** Only with stock.costs. */
  suppliers?: PartSupplierBuy[]; lastBuy?: { billNo: string; entryNo: number | null; at: string } | null;
}
export type PayMode = "cash"|"upi"|"bank"|"cheque";
/** payablePaise is absent without stock.costs. */
export interface Supplier { id: string; name: string; phone?: string | null; gstin?: string | null; creditDays?: number | null; active: boolean; payablePaise?: number; contactName?: string | null; address?: string | null; about?: string | null }
export interface SupplierSummary { month: string; payablePaise?: number; billedMonthPaise?: number; billsMonth?: number; paidMonthPaise?: number; paymentsMonth?: number }
export interface PurchaseLine { id: string; partId: string; qty: number; ratePaise?: number; gstRate: number; totalPaise?: number; part?: { id: string; name: string; unit: string } }
/** Every *Paise key is absent without stock.costs. */
export interface PurchaseBill {
  id: string; supplierId: string; billNo: string; billDate: string; totalPaise?: number; paidPaise?: number;
  status: "unpaid"|"partial"|"paid"; supplier?: { id: string; name: string }; lines?: PurchaseLine[]; payments?: SupplierPayment[];
  entryNo?: number | null; freightPaise?: number; roundOffPaise?: number; itemCount?: number; itemQty?: number;
}
export interface SupplierPayment { id: string; supplierId: string; purchaseBillId?: string | null; amountPaise?: number; mode: PayMode; ref?: string | null; createdAt: string }
export interface LedgerEntry { at: string; type: "bill"|"payment"; id: string; label: string; billNo?: string | null; entryNo?: number | null; mode?: PayMode | null; ref?: string | null; debitPaise?: number; creditPaise?: number; balancePaise?: number }
export interface SupplierDetail {
  supplier: Supplier; billedPaise?: number; paidPaise?: number; payablePaise?: number;
  bills: PurchaseBill[]; payments: SupplierPayment[]; ledger: LedgerEntry[];
  partsSupplied: { partId: string; name: string; lastAt: string; ratePaise?: number; prevRatePaise?: number | null }[];
}
export interface PurchaseInput {
  supplierId: string; billNo: string; billDate: string;
  lines: { partId: string; qty: number; ratePaise: number; gstRate?: number }[];
  paidPaise?: number; paidMode?: PayMode; paidRef?: string; freightPaise?: number; billPhoto?: string;
}
/** Rates and values are absent without stock.costs. */
export type PaidFrom = "cash"|"bank"|"upi"|"owner";
export interface ExpenseCategory { id: string; name: string; active?: boolean }
export interface Expense { id: string; categoryId: string; category?: { id: string; name: string }; amountPaise: number; paidFrom: PaidFrom; paidTo?: string | null; note?: string | null; date: string }
export interface ExpenseRequest { id: string; at: string; by: string | null; categoryId: string; amountPaise: number; paidFrom: PaidFrom; paidTo?: string; note?: string }
export interface ExpenseList { expenses: Expense[]; totalPaise: number; month?: { from: string; to: string; totalPaise: number; byCategory: { categoryId: string; name: string; amountPaise: number }[] }; approvalLimitPaise?: number }
export interface DailyClosing { id?: string; date: string; openingPaise: number; expectedPaise: number; countedPaise: number; differencePaise: number; note?: string | null; closedById?: string | null }
export interface CashMovement { at: string; type: "payment_in"|"advance"|"expense"|"supplier_payment"; id: string; label: string; amountPaise: number }
export interface CashDay {
  date: string; openingPaise: number; cashInPaise: number; cashOutPaise: number; depositPaise?: number; adjustPaise?: number; adjustments?: { id: string; kind: string; amountPaise: number; note: string | null; at: string }[]; expectedPaise: number;
  closing: (DailyClosing & { closedByName?: string | null }) | null; movements: CashMovement[];
  summary?: { collectedPaise: number; upiPaise: number; upiCount: number; cashCount: number; billedPaise: number; billCount: number; udhaarAddedPaise: number; expensesPaise: number; pendingUtrCount: number };
  expenses?: { id: string; category: string; note?: string | null; paidTo?: string | null; paidFrom: string; amountPaise: number }[];
  deposits?: { at: string; amountPaise: number; slip: string | null }[];
  recent?: { date: string; collectedPaise: number; differencePaise: number; note: string | null; closedByName: string | null }[];
}
export type CashStatus = "open" | "matched" | "short" | "excess" | "not_closed";
export interface CashBook {
  month: string; closings: DailyClosing[]; openingPaise?: number; cashInPaise?: number; cashOutPaise?: number; depositPaise?: number; depositCount?: number; closingPaise?: number;
  days?: { date: string; openingPaise: number; cashInPaise: number; cashOutPaise: number; depositPaise: number; closingPaise: number; gapPaise: number | null; status: CashStatus }[];
  deposits?: { date: string; amountPaise: number; slip: string | null }[]; flagged?: { date: string; gapPaise: number }[];
}
export interface DayEntry { at: string; kind: "bill" | "payment" | "expense" | "purchase" | "stock"; title: string; sub: string; mode: string; inPaise: number; outPaise: number; runningPaise: number | null; refId?: string; amountPaise?: number }
export interface DaySummary { billedPaise?: number; billCount?: number; collectedPaise?: number; upiPaise?: number; cashPaise?: number; cardPaise?: number; expensesPaise: number; expenseCount: number; inPaise: number; outPaise: number; netPaise: number; supplierCreditPaise?: number; udhaarPaise?: number }
/** Purchase and supplier-payment amounts are absent without stock.costs. */
export interface DayBook {
  date: string; entries?: DayEntry[]; summary?: DaySummary;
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
  customers: { customer: { id: string; name: string; phone?: string | null }; balancePaise: number; oldestIssuedAt: string; ageDays: number; bucket: string; billCount: number; plate?: string | null }[];
  totalPaise: number; pendingPaise?: number; averageAgeDays?: number;
}
export interface JobKindSplit { full: number; quick: number; avgFullDays: number; avgFullMins: number; avgQuickMins: number; longestFullDays: number; longestFullMins: number; longestQuickMins: number }
export interface JobsReport extends JobKindSplit {
  from: string; to: string; done: number; prevDone: number; open: number; openByStatus: { status: string; jobs: number }[];
  weeks: { label: string; jobs: number }[]; bestWeek: { label: string; jobs: number } | null;
  /** Everyone who closed a job or is an active mechanic, plus "Not assigned". No money. */
  mechanics: (JobKindSplit & { membershipId: string; name: string; total: number; daysPresent: number; daysMarked: number })[];
}
/** valuePaise fields are absent without stock.costs. */
export interface StockPart { id: string; name: string; onHand: number; min: number; group: string; supplier: string | null; valuePaise?: number; lastSold?: string | null }
export interface StockReport {
  from: string; to: string; asOf: string; partCount: number; lowCount: number; outCount: number;
  valuePaise?: number; slowValuePaise?: number; groups: { group: string; valuePaise?: number }[];
  low: StockPart[]; fast: { id: string; name: string; sold: number; lastsDays: number }[]; slow: StockPart[];
}
export type AttStatus = "present"|"absent"|"half"|"leave"|"weekoff";
export interface AttendanceRegister {
  month: string; staff: { membershipId: string; name: string; role: string }[];
  entries: { membershipId: string; date: string; status: AttStatus }[]; summary: Record<string, Partial<Record<AttStatus, number>>>;
}
export interface InvitePreview { garageName: string; staffName: string; roleName: string; ownerName?: string | null; roleKey?: string; old?: boolean }
/** `code` is shown to the owner once: it is not in the link or the message. */
export interface InviteResult { url: string; code: string; whatsappText: string; expiresInHours: number }
/** Error code the backend returns on /me when the Supabase user has no garage yet (404). */
export const NO_GARAGE = "NO_GARAGE";

/** Fired on every 403 so the app can refresh the signed-in member's permissions. */
export const FORBIDDEN_EVENT = "gos:forbidden";

export async function request<T>(path: string, init: RequestInit & { auth?: boolean } = {}): Promise<T> {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (init.auth !== false) {
    const t = await getToken();
    if (t) headers.Authorization = `Bearer ${t}`;
  }
  const sent = !!headers.Authorization;
  // money posts carry an Idempotency-Key, so a double click or a retry cannot post twice (see lib/idem.ts)
  const keyed = isMoneyPost(init.method, path);
  if (keyed) headers["Idempotency-Key"] = idemKey(path, init.body);
  // A dropped connection makes fetch throw a bare TypeError ("Failed to fetch"). Say what it means, and keep the
  // Idempotency-Key (idemDone is only called on success) so pressing Save again cannot post the money twice.
  let res: Response;
  try {
    res = await fetch(`${API_URL}/v1${path}`, { ...init, headers: { ...headers, ...(init.headers as Record<string, string> | undefined) } });
  } catch {
    // the request may have reached the server before the line dropped, so never claim nothing was saved
    const read = (init.method ?? "GET").toUpperCase() === "GET";
    throw new ApiError("NETWORK", read ? "No internet connection. Check your connection and try again." : "No internet connection. We could not confirm that this was saved. Check before you try again.", 0);
  }
  const text = await res.text();
  // a gateway error page (502 HTML) is not JSON: do not let JSON.parse turn it into a confusing SyntaxError
  let data: any = null;
  try { data = text ? JSON.parse(text) : null; } catch { if (res.ok) throw new ApiError("BAD_RESPONSE", "The server sent an unexpected reply. Try again.", res.status); }
  // A signed-in call that comes back 401 means the session ended: show the "signed out" screen once.
  if (res.status === 401 && sent && typeof window !== "undefined" && !path.startsWith("/auth/") && !window.location.pathname.startsWith("/session-expired")) {
    setStaffToken(null);
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- full reload clears all cached app data
    window.location.href = "/session-expired";
  }
  // Trial or plan over (402 PLAN_ENDED): show the full "plan has ended" screen instead of a small error.
  if (res.status === 402 && data?.error?.code === "PLAN_ENDED" && typeof window !== "undefined" && !window.location.pathname.startsWith("/app/settings/limit-reached")) {
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- full reload so the screen shows the fresh plan numbers
    window.location.href = "/app/settings/limit-reached";
  }
  // 403 = the role no longer allows this (it may have just been changed): tell the app so it re-reads /me (see Providers)
  if (res.status === 403 && typeof window !== "undefined" && path !== "/me") window.dispatchEvent(new Event(FORBIDDEN_EVENT));
  if (keyed && res.ok) idemDone(path, init.body);
  if (!res.ok) {
    throw new ApiError(data?.error?.code ?? "error", data?.error?.message ?? res.statusText, res.status, data?.error?.details);
  }
  return data as T;
}
export const body = (b: unknown) => JSON.stringify(b);
export const qs = (o: Record<string, string | undefined>) => {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(o)) if (v) p.set(k, v);
  const s = p.toString();
  return s ? `?${s}` : "";
};

export const api = {
  me: () => request<Me>("/me"),
  createGarage: (b: { garageName: string; ownerName: string; phone: string; city: string; address?: string; vehicleType?: string; gstType: string }) => request<{ garage: Garage }>("/auth/garage", { method: "POST", body: body(b) }).then((r) => r.garage),
  staffLogin: (b: { phone: string; pin: string }) => request<{ token: string }>("/auth/staff/login", { method: "POST", body: body(b), auth: false }),
  invite: (token: string) => request<InvitePreview>(`/invites/${token}`, { auth: false }),
  acceptInvite: (token: string, pin: string, proof: { phone: string; code: string }, extra: { name?: string; language?: "en" | "hi" } = {}) => request<{ token: string }>(`/invites/${token}/accept`, { method: "POST", body: body({ pin, ...proof, ...extra }), auth: false }),
  verifyInvite: (token: string, proof: { phone: string; code: string }) => request<{ ok: true }>(`/invites/${token}/verify`, { method: "POST", body: body(proof), auth: false }),
  garage: () => request<{ garage: Garage }>("/garage").then((r) => r.garage),
  updateGarage: (b: Partial<Garage> & Record<string, unknown>) => request<{ garage: Garage }>("/garage", { method: "PATCH", body: body(b) }).then((r) => r.garage),
  roles: () => request<RolesResult>("/roles"),
  updateRole: (id: string, permissions: string[]) => request<{ role: Role }>(`/roles/${id}`, { method: "PATCH", body: body({ permissions }) }).then((r) => r.role),
  staff: () => request<{ staff: Staff[] }>("/staff").then((r) => r.staff),
  addStaff: (b: { name: string; phone: string; roleId: string }) => request<{ staff: Staff }>("/staff", { method: "POST", body: body(b) }).then((r) => r.staff),
  updateStaff: (id: string, b: Partial<{ name: string; roleId: string; active: boolean }>) => request<{ staff: Staff }>(`/staff/${id}`, { method: "PATCH", body: body(b) }).then((r) => r.staff),
  inviteStaff: (id: string) => request<InviteResult>(`/staff/${id}/invite`, { method: "POST" }),
  resetStaffPin: (id: string) => request<InviteResult>(`/staff/${id}/reset-pin`, { method: "POST" }),
  cancelPinReset: (id: string) => request<{ revoked: number }>(`/staff/${id}/reset-pin`, { method: "DELETE" }),
  revokeInvite: (id: string) => request<{ revoked: number }>(`/staff/${id}/invite`, { method: "DELETE" }),
  customers: (q?: string) => request<{ customers: Customer[] }>(`/customers${qs({ q })}`).then((r) => r.customers),
  customer: (id: string) => request<{ customer: Customer }>(`/customers/${id}`).then((r) => r.customer),
  addCustomer: (b: { name: string; phone: string; notes?: string; type?: "person" | "company"; companyName?: string; gstin?: string; contactName?: string; contactPhone?: string; street?: string; city?: string; state?: string; pincode?: string }) => request<{ customer: Customer }>("/customers", { method: "POST", body: body(b) }).then((r) => r.customer),
  addVehicle: (customerId: string, b: { plate: string; make?: string; model?: string; fuel?: string; odometerKm?: number; variant?: string; year?: number; gearbox?: string; vin?: string; engineNo?: string }) => request<{ vehicle: Vehicle }>(`/customers/${customerId}/vehicles`, { method: "POST", body: body(b) }).then((r) => r.vehicle),
  vehicles: (plate: string) => request<{ vehicles: Vehicle[] }>(`/vehicles${qs({ plate })}`).then((r) => r.vehicles),
  jobs: (p: { status?: string; assigned?: string } = {}) => request<{ jobs: JobSummary[] }>(`/jobs${qs(p)}`).then((r) => r.jobs),
  job: (id: string) => request<{ job: Job }>(`/jobs/${id}`).then((r) => r.job),
  /** Contract: docs/garage-os/JOB_FLOW_V2.md. Either an existing customerId/vehicleId or an inline customer and vehicle. */
  createJob: (b: {
    customerId?: string; vehicleId?: string; appointmentId?: string;
    customer?: { name: string; phone: string; type: "person" | "company"; companyName?: string; gstin?: string };
    vehicle?: { plate: string; make?: string; model?: string; fuel?: "petrol"|"diesel"|"cng"|"ev"|"lpg"|"hybrid" };
    mechanicId?: string; complaint: string; voiceNoteText?: string; promisedAt?: string;
    /** true = start a separate job although this car already has an open one (otherwise the server answers 409 OPEN_JOB_EXISTS) */
    allowSeparate?: boolean;
  }) => request<{ job: Job }>("/jobs", { method: "POST", body: body(b) }).then((r) => r.job),
  /** Check in a booking: the server creates the job from it and marks the booking arrived. */
  arriveAppointment: (id: string, b: { vehicleId?: string; allowSeparate?: boolean; existingJobId?: string } = {}) => request<{ job: Job }>(`/appointments/${id}/arrive`, { method: "POST", body: body(b) }).then((r) => r.job),
  /** Car sold: move it to another customer (owner and manager only). Old jobs stay with the car. */
  patchVehicle: (id: string, b: Record<string, unknown>) => request<unknown>(`/vehicles/${id}`, { method: "PATCH", body: body(b) }),
  moveVehicle: (id: string, b: { customerId: string } | { customer: { name: string; phone: string; type: "person" } }) => request<{ to: { id: string; name: string } }>(`/vehicles/${id}/move`, { method: "POST", body: body(b) }),
  updateJob: (id: string, b: Partial<{ status: JobStatus; notes: string; complaint: string; promisedAt: string; estHours: number | null }>) => request<{ job: Job }>(`/jobs/${id}`, { method: "PATCH", body: body(b) }).then((r) => r.job),
  addLine: (id: string, b: { kind: "labour"|"part"; name: string; qty: number; unitPaise: number; partId?: string; gstRate?: number }) => request<{ line: JobLine }>(`/jobs/${id}/lines`, { method: "POST", body: body(b) }).then((r) => r.line),
  updateLine: (id: string, lineId: string, b: Partial<{ approved: boolean; qty: number; unitPaise: number; name: string; gstRate: number; partId: string | null }>) => request<{ line: JobLine }>(`/jobs/${id}/lines/${lineId}`, { method: "PATCH", body: body(b) }).then((r) => r.line),
  deleteLine: (id: string, lineId: string, reason?: string) => request<null>(`/jobs/${id}/lines/${lineId}`, { method: "DELETE", body: reason ? body({ reason }) : undefined }),
  assign: (id: string, membershipId: string | null) => request<{ job: Job }>(`/jobs/${id}/assign`, { method: "POST", body: body({ membershipId }) }).then((r) => r.job),
  makeBill: (id: string) => request<{ bill: Bill; created: boolean }>(`/jobs/${id}/bill`, { method: "POST" }),
  /** Tile totals over every bill (the list only carries the latest 100). Money fields depend on the role. */
  billsSummary: () => request<BillsSummary>("/bills-summary"),
  bills: (p: { status?: string; unpaid?: string } = {}) => request<{ bills: BillRow[] }>(`/bills${qs(p)}`).then((r) => r.bills),
  /** One page of bills (100), newest first. Pass the last page's nextCursor for "Load more"; from/to are IST dates; q searches customer, plate and bill number over every bill. */
  billsPage: (p: { from?: string; to?: string; cursor?: string; q?: string } = {}) => request<{ bills: BillRow[]; nextCursor: string | null }>(`/bills${qs(p)}`),
  /** Tab counts over ALL bills in the date range. */
  billCounts: (p: { from?: string; to?: string; q?: string } = {}) => request<{ counts: { all: number; paid: number; part: number; udhaar: number; cancelled: number } }>(`/bills/counts${qs(p)}`).then((r) => r.counts),
  billsExport: (p: { from?: string; to?: string } = {}) => request<{ bills: ExportBill[]; creditNotes: ExportNote[] }>(`/bills/export${qs(p)}`),
  gstr1: (month: string) => request<{ file: Record<string, unknown>; problems: string[] }>(`/reports/gstr1?month=${month}`),
  bill: (id: string) => request<{ bill: Bill }>(`/bills/${id}`).then((r) => r.bill),
  cancelBill: (id: string, reason: string) => request<{ bill: Bill }>(`/bills/${id}/cancel`, { method: "POST", body: body({ reason }) }).then((r) => r.bill),
  recordPayment: (id: string, b: { method: PayMethod | "udhaar"; amountPaise: number; utr?: string; ref?: string; promiseBy?: string; dueDate?: string }) => request<{ payment: Payment }>(`/bills/${id}/payments`, { method: "POST", body: body(b) }).then((r) => r.payment),
  billUpi: (id: string) => request<{ upiUri: string; amountPaise: number }>(`/bills/${id}/upi`),
  payments: (p: string | { status?: string; method?: string; from?: string; to?: string; q?: string } = "pending") => request<{ payments: Payment[] }>(`/payments${qs(typeof p === "string" ? { status: p } : p)}`).then((r) => r.payments),
  utrCheck: (utr: string) => request<{ used: boolean; payment?: { status: string; createdAt: string; bill?: { id: string; number: number; issuedAt: string; customer?: { name: string } } } }>(`/payments/utr-check${qs({ utr })}`),
  confirmPayment: (id: string) => request<{ payment: Payment }>(`/payments/${id}/confirm`, { method: "POST" }).then((r) => r.payment),
  rejectPayment: (id: string, reason?: string) => request<{ payment: Payment }>(`/payments/${id}/reject`, { method: "POST", body: body(reason ? { reason } : {}) }).then((r) => r.payment),
  publicBill: (billId: string, sig: string) => request<PublicBill>(`/pay/${billId}${qs({ s: sig })}`, { auth: false }),
  submitUtr: (billId: string, sig: string, utr: string) => request<{ payment: { id: string; status: "pending"; amountPaise: number; utr: string } }>(`/pay/${billId}/utr${qs({ s: sig })}`, { method: "POST", body: body({ utr }), auth: false }).then((r) => r.payment),
  udhaar: () => request<UdhaarResult>("/udhaar"),
  udhaarPage: () => request<UdhaarPage>("/udhaar"),
  udhaarLedger: (id: string) => request<UdhaarLedger>(`/udhaar/customers/${id}`),
  udhaarRemind: (id: string, channel: "whatsapp" | "call" = "whatsapp", note?: string) => request<{ ok: boolean }>(`/udhaar/customers/${id}/remind`, { method: "POST", body: body({ channel, note }) }),
  udhaarPromise: (id: string, date: string, note?: string) => request<{ date: string }>(`/udhaar/customers/${id}/promise`, { method: "POST", body: body({ date, note }) }),
  udhaarOpening: (id: string, b: { amountPaise: number; date?: string; note?: string }) => request<{ entry: { id: string } }>(`/udhaar/customers/${id}/opening`, { method: "POST", body: body(b) }),
  udhaarWriteOff: (id: string, b: { amountPaise: number; reason: string }) => request<{ entry: { id: string } | null; writtenOffPaise: number; remainingPaise: number }>(`/udhaar/customers/${id}/write-off`, { method: "POST", body: body(b) }),
  udhaarPay: (id: string, b: { amountPaise: number; method: PayMethod; utr?: string }) => request<{ paidPaise: number; parts: { billId: string; billNumber: number; amountPaise: number }[]; openingPaise: number; remainingPaise: number }>(`/udhaar/customers/${id}/pay`, { method: "POST", body: body(b) }),
  reversePayment: (id: string, reason: string) => request<{ payment: Payment }>(`/payments/${id}/reverse`, { method: "POST", body: body({ reason }) }).then((r) => r.payment),
  udhaarLimit: (id: string, limitPaise: number) => request<{ limitPaise: number }>(`/udhaar/customers/${id}/limit`, { method: "PUT", body: body({ limitPaise }) }),
  udhaarSettings: (b: Partial<UdhaarSettings>) => request<UdhaarSettings>("/udhaar/settings", { method: "PUT", body: body(b) }),
  udhaarRemindOver: (minDays: number) => request<{ customers: { customer: { id: string; name: string; phone?: string | null }; balancePaise: number; ageDays: number }[] }>("/udhaar/remind-over", { method: "POST", body: body({ minDays }) }),
  today: () => request<Today>("/today"),
  todaySummary: () => request<TodaySummary>("/today/summary"),
  jobsList: (p: Record<string, string | undefined> = {}) => request<JobsListResult>(`/jobs-list${qs(p)}`),
  workload: () => request<WorkloadResult>("/workload"),
  search: (q: string) => request<SearchResult>(`/search${qs({ q })}`),
  notificationsFeed: () => request<{ items: FeedItem[] }>("/notifications/feed").then((r) => r.items),
  notifications: () => request<{ notifications: Notice[]; unread: number }>("/notifications"),
  // Phase 2
  parts: (p: { q?: string; low?: string } = {}) => request<{ parts: Part[] }>(`/parts${qs(p)}`).then((r) => r.parts),
  part: (id: string) => request<PartDetail>(`/parts/${id}`),
  createPart: (b: PartInput) => request<{ part: Part }>("/parts", { method: "POST", body: body(b) }).then((r) => r.part),
  updatePart: (id: string, b: Omit<PartInput, "openingQty">) => request<{ part: Part }>(`/parts/${id}`, { method: "PATCH", body: body(b) }).then((r) => r.part),
  adjustPart: (id: string, b: { qty: number; note: string }) => request<{ part: Part; movement: StockMovement }>(`/parts/${id}/adjust`, { method: "POST", body: body(b) }),
  makeBarcode: (id: string) => request<{ part: Part }>(`/parts/${id}/barcode`, { method: "POST" }).then((r) => r.part),
  catalogue: () => request<Catalogue>("/catalogue"),
  /** Names and time of the garage's services (no prices). */
  serviceNames: () => request<{ fromCatalogue: boolean; services: { id: string | null; name: string; time: string; online: boolean }[] }>("/service-names"),
  service: (id: string) => request<{ service: ServiceDoc }>(`/catalogue/services/${id}`).then((r) => r.service),
  saveService: (id: string | null, b: Partial<Omit<ServiceDoc, "id" | "kit" | "kitTotalPaise" | "usedThisYear" | "lastJob">> & { kit?: { partId: string; qty: number }[] }) =>
    request<{ service: ServiceDoc }>(id ? `/catalogue/services/${id}` : "/catalogue/services", { method: id ? "PATCH" : "POST", body: body(b) }).then((r) => r.service),
  supplierSummary: (month?: string) => request<SupplierSummary>(`/suppliers/summary${qs({ month })}`),
  suppliers: () => request<{ suppliers: Supplier[] }>("/suppliers").then((r) => r.suppliers),
  supplier: (id: string) => request<SupplierDetail>(`/suppliers/${id}`),
  addSupplier: (b: { name: string; phone?: string; gstin?: string; creditDays?: number; contactName?: string; address?: string; about?: string }) => request<{ supplier: Supplier }>("/suppliers", { method: "POST", body: body(b) }).then((r) => r.supplier),
  updateSupplier: (id: string, b: Partial<{ name: string; phone: string | null; gstin: string | null; creditDays: number | null; active: boolean; contactName: string | null; address: string | null; about: string | null }>) => request<{ supplier: Supplier }>(`/suppliers/${id}`, { method: "PATCH", body: body(b) }).then((r) => r.supplier),
  paySupplier: (id: string, b: { amountPaise: number; mode: PayMode; ref?: string; purchaseBillId?: string; tdsPaise?: number; paidOn?: string; note?: string }) => request<{ payment: SupplierPayment }>(`/suppliers/${id}/payments`, { method: "POST", body: body(b) }).then((r) => r.payment),
  purchases: (p: { supplierId?: string; from?: string; to?: string } = {}) => request<{ purchases: PurchaseBill[] }>(`/purchases${qs(p)}`).then((r) => r.purchases),
  purchase: (id: string) => request<{ purchase: PurchaseBill }>(`/purchases/${id}`).then((r) => r.purchase),
  createReturn: (b: { supplierId: string; noteNo: string; reason: string; lines: { partId: string; qty: number }[]; purchaseBillId?: string }) => request<{ return: { supplierId: string; noteNo: string; pieces: number; lines: number; creditPaise?: number } }>("/purchases/returns", { method: "POST", body: body(b) }).then((r) => r.return),
  createPurchase: (b: PurchaseInput) => request<{ purchase: PurchaseBill }>("/purchases", { method: "POST", body: body(b) }).then((r) => r.purchase),
  expenses: (p: { from?: string; to?: string; categoryId?: string } = {}) => request<ExpenseList>(`/expenses${qs(p)}`),
  /** Full form: may answer pendingApproval (manager above the limit) instead of an expense. */
  createCounterBill: (b: CounterBillInput) => request<{ bill: Bill }>("/bills", { method: "POST", body: body(b) }),
  creditNotes: (billId?: string) => request<{ notes: CreditNoteDoc[] }>(`/credit-notes${billId ? `?billId=${billId}` : ""}`).then((r) => r.notes),
  createCreditNote: (b: { billId: string; reason: "wrong_amount" | "returned" | "duplicate"; lines: { lineId: string; creditPaise: number }[]; mode: "upi" | "cash" | "udhaar"; utr?: string }) => request<{ note: CreditNoteDoc }>("/credit-notes", { method: "POST", body: body(b) }).then((r) => r.note),
  approveCreditNote: (id: string) => request<{ note: CreditNoteDoc }>(`/credit-notes/${id}/approve`, { method: "POST" }).then((r) => r.note),
  /** `since`: first month on screen, so credit left over inside the period is carried forward */
  gstReport: (month: string, since?: string) => request<GstReport>(`/reports/gst?month=${month}${since ? `&since=${since}` : ""}`),
  tallyLedgers: () => request<{ ledgers: Record<string, string> }>("/reports/tally-ledgers").then((r) => r.ledgers),
  saveTallyLedgers: (l: Record<string, string>) => request<{ ledgers: Record<string, string> }>("/reports/tally-ledgers", { method: "PUT", body: body(l) }).then((r) => r.ledgers),
  exportHistory: () => request<{ history: { at: string; month: string; formats: string[]; by: string }[] }>("/reports/export").then((r) => r.history),
  logExport: (b: { month: string; formats: string[]; by: string; kind?: "download" | "share"; email?: string }) => request<{ history: { at: string; month: string; formats: string[]; by: string }[] }>("/reports/export/log", { method: "POST", body: body(b) }),
  /** Opening cash float / owner put money in / owner took money out. cash.close only; a closed day is refused. */
  addCashAdjustment: (b: { kind: "opening" | "owner_in" | "owner_out"; amountPaise: number; date?: string; note?: string }) => request<{ adjustment: { id: string } }>("/cash/adjustments", { method: "POST", body: body(b) }),
  /** Give back unused job advance money. */
  refundAdvance: (jobId: string, b: { amountPaise: number; method: PayMethod; note?: string }) => request<{ advance: { id: string } }>(`/jobs/${jobId}/advance/refund`, { method: "POST", body: body(b) }),
  /** Owner only: cancel a wrong purchase bill (nothing paid on it). */
  cancelPurchase: (id: string) => request<{ purchase: { id: string; status: string } }>(`/purchases/${id}/cancel`, { method: "POST" }),
  addDeposit: (b: { amountPaise: number; slip?: string; date?: string }) => request<{ deposit: { date: string } }>("/cash/deposits", { method: "POST", body: body(b) }),
  cashDay: (date?: string) => request<CashDay>(`/cash/day${qs({ date })}`),
  closeCash: (b: { date?: string; countedPaise: number; note?: string }) => request<{ closing: DailyClosing }>("/cash/close", { method: "POST", body: body(b) }).then((r) => r.closing),
  cashBook: (month?: string) => request<CashBook>(`/cash/book${qs({ month })}`),
  daybook: (date?: string) => request<DayBook>(`/daybook${qs({ date })}`),
  appointments: (p: { from?: string; to?: string; status?: string } = {}) => request<{ appointments: Appointment[] }>(`/appointments${qs(p)}`).then((r) => r.appointments),
  addAppointment: (b: { customerId: string; vehicleId?: string; serviceNote: string; startsAt: string }) => request<{ appointment: Appointment }>("/appointments", { method: "POST", body: body(b) }).then((r) => r.appointment),
  updateAppointment: (id: string, b: Partial<{ vehicleId: string | null; serviceNote: string; startsAt: string; status: "booked"|"confirmed"|"arrived"|"no_show"|"cancelled"; cancelReason: string | null }>) => request<{ appointment: Appointment }>(`/appointments/${id}`, { method: "PATCH", body: body(b) }).then((r) => r.appointment),
  salesReport: (p: { from?: string; to?: string } = {}) => request<SalesReport>(`/reports/sales${qs(p)}`),
  ageingReport: () => request<AgeingReport>("/reports/udhaar-ageing"),
  jobsReport: (p: { from?: string; to?: string } = {}) => request<JobsReport>(`/reports/jobs${qs(p)}`),
  stockReport: (p: { from?: string; to?: string } = {}) => request<StockReport>(`/reports/stock${qs(p)}`),
  attendance: (month?: string) => request<AttendanceRegister>(`/attendance${qs({ month })}`),
  setAttendance: (b: { membershipId: string; date: string; status: AttStatus }) => request<{ attendance: { membershipId: string; date: string; status: AttStatus } }>("/attendance", { method: "PUT", body: body(b) }).then((r) => r.attendance),
  audit: () => request<{ logs: AuditEntry[] }>("/audit").then((r) => r.logs),
};

// Top bar (AppTopbar board)
export interface SearchResult {
  vehicles: { id: string; plate: string; make?: string | null; model?: string | null; fuel?: string | null; customerId: string; customerName: string | null; lastJob: { status: string; createdAt: string } | null }[];
  jobs: { id: string; number: number; status: string; complaint: string; createdAt: string; vehicle: { plate: string; make?: string | null; model?: string | null }; customer?: { name: string }; assignee?: string | null; estimatePaise?: number }[];
  customers: { id: string; name: string; phone: string; vehicles: { plate: string; make?: string | null; model?: string | null }[] }[];
  bills: { id: string; number: number; status: string; createdAt: string; totalPaise?: number; paidPaise?: number; customer: { name: string } }[];
}
export interface FeedItem { id: string; tab: "Approvals" | "Payments" | "Staff" | "System"; tone: "approve" | "pay" | "staff" | "sys" | "warn"; icon: string; title: string; note: string; at: string; cta: string; href: string }
export interface Notice { kind: string; title: string; note: string; href: string; count: number; tone: "warn" | "info" | "ok" | "bad" }
