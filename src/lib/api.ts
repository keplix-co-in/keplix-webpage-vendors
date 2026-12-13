import { getToken, setStaffToken } from "./session";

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
  /** module on/off from Settings → Modules; missing on older backends */
  modules?: Record<string, boolean>;
}
export interface Garage {
  id: string; name: string; phone?: string; city?: string; address?: string | null; placeOfSupply?: string | null; vehicleType?: "car"|"bike"|"both"; languages?: string[]; bankAccountNo?: string | null; bankIfsc?: string | null;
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
export interface JobLine { id: string; kind: "labour"|"part"; name: string; qty: number; unitPaise?: number; totalPaise?: number; approved: boolean; partId?: string | null; gstRate?: number; rejected?: boolean; done?: boolean; approval?: "pending"|"whatsapp"|"call"|"declined"; approvedBy?: string | null; approvedAt?: string | null; optional?: boolean; partNo?: string | null; extraWorkId?: string | null }
export interface JobEvent { id: string; type: string; payload?: Record<string, unknown>; actorMembershipId?: string | null; createdAt: string }
export interface Job extends JobSummary {
  lines?: JobLine[]; events?: JobEvent[]; odometerKm?: number | null; notes?: string | null;
  bill?: { id: string; number: number; status: string } | null;
}
export interface BillLine { id?: string; hsn?: string | null; kind: string; name: string; qty: number; unitPaise?: number | null; totalPaise?: number | null; gstRate?: number; taxPaise?: number | null; partId?: string | null }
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
export interface BillRow extends Bill { paidBy?: PayMethod[]; pendingUtrPaise?: number; pendingCount?: number }
export interface UdhaarCustomer extends UdhaarRow { billCount: number; vehicleNote: string | null; ageDays: number; bucket: string; limitPaise: number; limitUsedPct: number; lastReminderAt: string | null }
export interface UdhaarRule { day: number; label: string; auto: boolean; text: string }
export interface UdhaarSettings { defaultLimitPaise: number; fleetLimitPaise: number; schedule: { first: boolean; repeat: boolean; stop: boolean; window: boolean }; stopNewJobs?: boolean; ownerOverride?: boolean; askAdvance?: boolean; rules?: UdhaarRule[] }
export interface ReminderRow { customerId: string; name: string; at: string; channel: string; paidAfter: { amountPaise: number; method: string; at: string } | null }
export interface CreditNoteDoc { id: string; no: string; billId: string; billNumber: number; customerName: string; reason: string; lines: { lineId: string; name: string; hsn: string | null; creditPaise: number; taxPaise: number }[]; mode: "upi" | "cash" | "udhaar"; utr?: string | null; taxablePaise: number; cgstPaise: number; sgstPaise: number; totalPaise: number; status: "created" | "pending_approval"; createdAt: string }
export interface AdvanceDoc { id: string; customerId: string; customerName: string; jobId: string | null; jobNumber: number | null; plate: string | null; amountPaise: number; method: "cash" | "upi"; utr: string | null; note: string | null; status: "held" | "adjusted" | "refunded"; takenAt: string; adjustedBillId?: string | null; adjustedAt?: string; adjustedNote?: string | null; refundedAt?: string; refundMode?: "cash" | "upi" }
export interface AdvancesPage { advances: AdvanceDoc[]; heldPaise: number; heldCount: number; adjustedMonthPaise: number; refundedMonthPaise: number; lastRefund: AdvanceDoc | null }
export interface InsurerDoc { id: string; name: string; type: "insurer" | "tpa"; contact: string; phone: string; gstin: string | null; usualDays: number }
export interface InsurerRow extends InsurerDoc { openClaims: number; pendingPaise: number; claims: { id: string; no: string; title: string; step: string; insurerPaysPaise: number }[] }
export interface ClaimDoc { id: string; no: string; jobId: string | null; jobNumber: number | null; plate: string | null; vehicle: string; customerName: string; phone: string | null; insurerId: string; policyNo: string; claimNo: string | null; accidentDate: string | null; surveyorName: string | null; surveyorPhone: string | null; surveyAt: string | null; payType: "cashless" | "reimbursement"; estimatePaise: number; insurerPaysPaise: number; customerPaysPaise: number; step: number; draft: boolean; docs: Record<string, boolean>; events: { at: string; text: string }[]; insurerPaidPaise: number; insurerPaidAt: string | null; createdAt: string; insurer?: InsurerDoc | null; steps?: string[]; docNames?: string[] }
export interface CatRow { id: string; name: string; hindi: string; budgetPaise: number; spentPaise: number; count: number; pct: number | null; status: "ok" | "near" | "over" | "no_budget" }
export interface CatBoard { month: string; from: string; to: string; categories: CatRow[]; totalSpentPaise: number; totalBudgetPaise: number; totalPct: number | null }
export interface TaxRow { taxablePaise: number; cgstPaise: number; sgstPaise: number; taxPaise: number }
export interface GstReport { month: string; from: string; to: string; gstin: string | null; gstType: string; name: string; taxableSalesPaise: number; invoiceCount: number; gstCollectedPaise: number; cgstPaise: number; sgstPaise: number; inputCreditPaise: number; inputCgstPaise: number; inputSgstPaise: number; toPayPaise: number; gstr1: (TaxRow & { type: string; invoices: number })[]; hsn: (TaxRow & { code: string; what: string; rate: number })[]; creditNoteCount: number }
export interface CounterBillInput { customerId?: string; customerName?: string; phone?: string; gstin?: string; businessName?: string; interstate?: boolean; lines: { name: string; hsn?: string; qty: number; unitPaise: number; gstRate: number; partId?: string }[]; discountPaise: number; payMode: "upi" | "cash" | "udhaar" | "card"; note?: string }
export interface UdhaarPage { customers: UdhaarCustomer[]; totalPaise: number; buckets: { key: string; label: string; totalPaise: number; names: string[] }[]; settings: UdhaarSettings; oldest: { name: string; ageDays: number } | null }
export interface LedgerEntry2 { at: string; kind: "bill" | "payment"; id: string; ref: string; what: string; note: string; debitPaise: number; creditPaise: number; balancePaise: number }
export interface UdhaarLedger {
  customer: { id: string; name: string; phone?: string | null }; vehicle: { plate: string; make?: string | null; model?: string | null } | null;
  balancePaise: number; openBillIds: string[]; ageDays: number; limitPaise: number; limitUsedPct: number; limitIsCustom: boolean; entries: LedgerEntry2[];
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
  id: string; number: number; status: JobStatus; complaint: string; createdAt: string; promisedAt?: string | null;
  plate: string | null; make: string | null; model: string | null; customerName?: string | null; customerPhone?: string | null;
  assignedTo: { id: string; name: string } | null; deliveredToday: boolean; tasks: string[]; partAsk: string | null; estimatePaise?: number;
}
export interface TodaySummary {
  date: string; jobs?: TodayCard[]; doneThisWeek?: number;
  partAsks?: { jobId: string; number: number; car: string; part: string; by: string | null; amountPaise?: number }[];
  payments?: { id: string; amountPaise: number; utr: string | null; at: string; billNumber: number | null; customerName: string; car: string | null }[];
  money?: { collectedPaise: number; upiPaise: number; cashPaise: number; expensesPaise?: number; drawerPaise?: number };
  upiId?: string | null;
  udhaar?: { totalPaise: number; customerCount: number; rows: { customer: { id: string; name: string; phone: string }; note: string | null; billCount: number; oldestIssuedAt: string; balancePaise: number; lastReminderAt: string | null }[] };
  bills?: { todayCount: number; todayTotalPaise?: number };
}
export interface JobsListRow { id: string; number: number; status: JobStatus; complaint: string; createdAt: string; plate: string | null; make: string | null; model: string | null; customerName: string | null; assignedTo: { id: string; name: string } | null; amountPaise?: number; payment?: "paid"|"unpaid"|"part"|"udhaar" }
export interface JobsListResult { page: number; pageSize: number; total: number; counts: { all: number; open: number; ready: number; unpaid: number | null }; mechanics: { id: string; name: string }[]; jobs: JobsListRow[] }
export interface WorkJob { id: string; number: number; status: JobStatus; complaint: string; plate: string | null; make: string | null; model: string | null; assignedToId: string | null; hours: number; bay: string | null; done: boolean }
export interface WorkloadResult {
  date: string; dayHours: number;
  mechanics: { id: string; name: string; bookedHours: number; doneHours: number; openHours: number; freeHours: number; jobs: WorkJob[] }[];
  unassigned?: WorkJob[]; bays?: { name: string; note: string; job: WorkJob | null }[]; yard?: { id: string; number: number; plate: string | null; car: string; status: JobStatus }[];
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
  customerName: string; declined?: string[];
  lastPayment?: { utrLast4: string | null; method: string; at: string } | null;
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
  by?: string | null; refLabel?: string | null; refDetail?: string | null;
}
export interface CountLine { id: string; partId: string; name: string; partNo: string | null; rack: string | null; unit: string; expectedQty: number; countedQty: number | null; diffQty: number; valuePaise?: number }
export interface StockCountDoc { id: string; number: number; label: string; status: "counting" | "waiting" | "approved"; createdAt: string; approvedAt: string | null; startedBy: string | null; approvedBy: string | null; lines: CountLine[]; summary: { parts: number; withDifference: number; netPaise?: number } }
export interface CatRow { id: string; name: string; note: string | null; code: string | null; gstRate: number; pricePaise: number; used: number }
export interface LabourRate { size: string; cars: string; ratePaise: number }
export interface Catalogue { services: CatRow[]; parts: CatRow[]; packages: CatRow[]; labourRates: LabourRate[] }
export interface SizePrice { size: string; cars: string; pricePaise: number; hours: number }
export interface ServiceDoc {
  id: string; name: string; note?: string | null; groupName?: string | null; description?: string | null; sacCode?: string | null; gstRate: number; prices: SizePrice[];
  kit: { partId: string; qty: number; name: string; unit: string; onHand: number; sellPaise: number; amountPaise: number }[]; kitTotalPaise: number;
  showOnBooking: boolean; showOnEstimate: boolean; allowDiscount: boolean; checklist?: string | null; usedThisYear: number; lastJob: { number: number; complaint: string } | null;
}
export interface PackageDoc { id: string; name: string; kind: "package" | "amc"; pricePaise: number; gstRate: number; validMonths: number; visits: number; partsDiscountPct: number; services: string[]; terms?: string | null; remind: boolean; active: boolean; sold?: number }
export interface PackagesResult {
  packages: PackageDoc[]; summary: { activePackages: number; customers: number; renewalsDue: number; valuePaise: number };
  customers: { contractId: string; customer: string; phone: string; plate: string; package: string; used: number; left: number; nextDueOn: string | null; status: string }[];
  renewals: { contractId: string; customer: string; phone: string; package: string; endsOn: string; vehicles: number; unusedVisits: number }[];
}
export interface AmcDoc {
  contract: { id: string; status: string; startsOn: string; endsOn: string; daysLeft: number };
  package: { id: string; name: string; pricePaise: number; gstRate: number; partsDiscountPct: number; visits: number; validMonths: number };
  customer: { id: string; name: string; phone: string };
  vehicles: { vehicleId: string; plate: string; car: string; used: number; left: number; lastVisit: string | null; nextDueOn: string | null; status: string }[];
  visits: { id: string; doneOn: string; plate: string; visitNo: number; of: number; work: string; extraPaise: number; jobId?: string | null }[];
  summary: { vehicles: number; used: number; left: number; total: number; valuePaise: number };
  invoices: { id: string; number: number; date: string; totalPaise: number; status: string }[];
}
export interface MovementsResult { movements: (StockMovement & { part?: { name: string; unit: string } })[]; summary: { count: number; piecesIn: number; piecesOut: number; corrections: number } }
export interface PartSupplierBuy { supplierId: string; name: string; billId: string; billNo: string; entryNo: number | null; at: string; ratePaise: number; prevRatePaise: number | null }
export interface PartDetail {
  part: Part; movements: StockMovement[];
  usedOnJobs: { jobId: string; number: number; plate: string | null; customer: string | null; what: string; at: string }[];
  usedToday: boolean;
  /** Only with stock.costs. */
  suppliers?: PartSupplierBuy[]; lastBuy?: { billNo: string; entryNo: number | null; at: string } | null;
}
export interface Valuation {
  parts: { id: string; name: string; unit: string; category: string | null; onHand: number; buyPaise: number; valuePaise: number }[];
  totalValuePaise: number; negativeCount: number; pieces: number;
  outOfStock: { id: string; name: string }[];
  categories: { name: string; valuePaise: number }[];
  dead: { id: string; name: string; onHand: number; unit: string; lastMovedAt: string | null; valuePaise: number }[];
  deadTotalPaise: number;
  fast: { id: string; name: string; used90: number; onHand: number; coverDays: number | null }[];
  turnoverPerYear: number | null;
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
  entryNo?: number | null; freightPaise?: number; roundOffPaise?: number; itemCount?: number; itemQty?: number; purchaseOrderId?: string | null; purchaseOrder?: { id: string; poNo: number } | null;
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
  paidPaise?: number; paidMode?: PayMode; paidRef?: string; freightPaise?: number; purchaseOrderId?: string; billPhoto?: string;
}
export type PoStatus = "sent" | "partial" | "received" | "cancelled";
export interface PurchaseOrderLine { id: string; partId: string; qty: number; receivedQty: number; pendingQty: number; gstRate: number; ratePaise?: number; valuePaise?: number; part?: { id: string; name: string; unit: string } }
/** Rates and values are absent without stock.costs. */
export interface PurchaseOrder {
  id: string; poNo: number; status: PoStatus; supplierId: string; supplier?: { id: string; name: string }; note?: string | null;
  expectedOn?: string | null; sentVia?: string | null; sentAt?: string | null; cancelReason?: string | null; cancelledAt?: string | null; createdAt: string;
  lines: PurchaseOrderLine[]; lineCount?: number; orderedQty: number; receivedQty: number; pendingQty: number; valuePaise?: number; orderedBy?: string | null;
  events?: { id: string; what: string; kind: string; at: string; by: string | null }[]; bills?: { id: string; billNo: string; entryNo: number | null }[];
}
export type PaidFrom = "cash"|"bank"|"upi"|"owner";
export interface ExpenseCategory { id: string; name: string; active?: boolean }
export interface Expense { id: string; categoryId: string; category?: { id: string; name: string }; amountPaise: number; paidFrom: PaidFrom; paidTo?: string | null; note?: string | null; date: string }
export interface ExpenseRequest { id: string; at: string; by: string | null; categoryId: string; amountPaise: number; paidFrom: PaidFrom; paidTo?: string; note?: string }
export interface ExpenseList { expenses: Expense[]; totalPaise: number; month?: { from: string; to: string; totalPaise: number; byCategory: { categoryId: string; name: string; amountPaise: number }[] }; approvalLimitPaise?: number }
export interface DailyClosing { id?: string; date: string; openingPaise: number; expectedPaise: number; countedPaise: number; differencePaise: number; note?: string | null; closedById?: string | null }
export interface CashMovement { at: string; type: "payment_in"|"expense"|"supplier_payment"; id: string; label: string; amountPaise: number }
export interface CashDay {
  date: string; openingPaise: number; cashInPaise: number; cashOutPaise: number; depositPaise?: number; expectedPaise: number;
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
  totalPaise: number; averageAgeDays?: number;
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
export interface InvitePreview { garageName: string; staffName: string; roleName: string; ownerName?: string | null; roleKey?: string }
export interface InviteResult { url: string; whatsappText: string; expiresInHours: number }
/** Error code the backend returns on /me when the Supabase user has no garage yet (404). */
export const NO_GARAGE = "NO_GARAGE";

export async function request<T>(path: string, init: RequestInit & { auth?: boolean } = {}): Promise<T> {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (init.auth !== false) {
    const t = await getToken();
    if (t) headers.Authorization = `Bearer ${t}`;
  }
  const sent = !!headers.Authorization;
  const res = await fetch(`${API_URL}/v1${path}`, { ...init, headers: { ...headers, ...(init.headers as Record<string, string> | undefined) } });
  const text = await res.text();
  const data = text ? JSON.parse(text) : null;
  // A signed-in call that comes back 401 means the session ended: show the "signed out" screen once.
  if (res.status === 401 && sent && typeof window !== "undefined" && !path.startsWith("/auth/") && !window.location.pathname.startsWith("/session-expired")) {
    setStaffToken(null);
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- full reload clears all cached app data
    window.location.href = "/session-expired";
  }
  if (!res.ok) {
    throw new ApiError(data?.error?.code ?? "error", data?.error?.message ?? res.statusText, res.status);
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
  acceptInvite: (token: string, pin: string, extra: { name?: string; language?: "en" | "hi" } = {}) => request<{ token: string }>(`/invites/${token}/accept`, { method: "POST", body: body({ pin, ...extra }), auth: false }),
  garage: () => request<{ garage: Garage }>("/garage").then((r) => r.garage),
  updateGarage: (b: Partial<Garage> & Record<string, unknown>) => request<{ garage: Garage }>("/garage", { method: "PATCH", body: body(b) }).then((r) => r.garage),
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
  /** Contract: docs/garage-os/JOB_FLOW_V2.md. Either an existing customerId/vehicleId or an inline customer and vehicle. */
  createJob: (b: {
    customerId?: string; vehicleId?: string;
    customer?: { name: string; phone: string; type: "person" | "company"; companyName?: string; gstin?: string };
    vehicle?: { plate: string; make?: string; model?: string; fuel?: "petrol"|"diesel"|"cng"|"ev"|"lpg"|"hybrid" };
    mechanicId?: string; complaint: string; voiceNoteText?: string; promisedAt?: string;
  }) => request<{ job: Job }>("/jobs", { method: "POST", body: body(b) }).then((r) => r.job),
  updateJob: (id: string, b: Partial<{ status: JobStatus; notes: string; complaint: string; promisedAt: string }>) => request<{ job: Job }>(`/jobs/${id}`, { method: "PATCH", body: body(b) }).then((r) => r.job),
  addLine: (id: string, b: { kind: "labour"|"part"; name: string; qty: number; unitPaise: number; partId?: string; gstRate?: number }) => request<{ line: JobLine }>(`/jobs/${id}/lines`, { method: "POST", body: body(b) }).then((r) => r.line),
  updateLine: (id: string, lineId: string, b: Partial<{ approved: boolean; qty: number; unitPaise: number; name: string; gstRate: number; partId: string | null }>) => request<{ line: JobLine }>(`/jobs/${id}/lines/${lineId}`, { method: "PATCH", body: body(b) }).then((r) => r.line),
  deleteLine: (id: string, lineId: string) => request<null>(`/jobs/${id}/lines/${lineId}`, { method: "DELETE" }),
  assign: (id: string, membershipId: string | null) => request<{ job: Job }>(`/jobs/${id}/assign`, { method: "POST", body: body({ membershipId }) }).then((r) => r.job),
  makeBill: (id: string) => request<{ bill: Bill; created: boolean }>(`/jobs/${id}/bill`, { method: "POST" }),
  bills: (p: { status?: string; unpaid?: string } = {}) => request<{ bills: BillRow[] }>(`/bills${qs(p)}`).then((r) => r.bills),
  billsExport: (p: { from?: string; to?: string } = {}) => request<{ bills: Record<string, string | number>[] }>(`/bills/export${qs(p)}`).then((r) => r.bills),
  bill: (id: string) => request<{ bill: Bill }>(`/bills/${id}`).then((r) => r.bill),
  cancelBill: (id: string, reason: string) => request<{ bill: Bill }>(`/bills/${id}/cancel`, { method: "POST", body: body({ reason }) }).then((r) => r.bill),
  recordPayment: (id: string, b: { method: PayMethod | "udhaar"; amountPaise: number; utr?: string; ref?: string; promiseBy?: string; dueDate?: string }) => request<{ payment: Payment }>(`/bills/${id}/payments`, { method: "POST", body: body(b) }).then((r) => r.payment),
  billUpi: (id: string) => request<{ upiUri: string; amountPaise: number }>(`/bills/${id}/upi`),
  payments: (p: string | { status?: string; method?: string; from?: string; to?: string; q?: string } = "pending") => request<{ payments: Payment[] }>(`/payments${qs(typeof p === "string" ? { status: p } : p)}`).then((r) => r.payments),
  utrCheck: (utr: string) => request<{ used: boolean; payment?: { status: string; createdAt: string; bill?: { id: string; number: number; issuedAt: string; customer?: { name: string } } } }>(`/payments/utr-check${qs({ utr })}`),
  matchUtrs: (utrs: string[]) => request<{ results: { utr: string; found: boolean; paymentId?: string; status?: string; amountPaise?: number; bill?: { id: string; number: number; customer?: { name: string } } }[] }>("/payments/match", { method: "POST", body: body({ utrs }) }).then((r) => r.results),
  confirmPayment: (id: string) => request<{ payment: Payment }>(`/payments/${id}/confirm`, { method: "POST" }).then((r) => r.payment),
  rejectPayment: (id: string, reason?: string) => request<{ payment: Payment }>(`/payments/${id}/reject`, { method: "POST", body: body(reason ? { reason } : {}) }).then((r) => r.payment),
  publicBill: (billId: string, sig: string) => request<PublicBill>(`/pay/${billId}${qs({ s: sig })}`, { auth: false }),
  submitUtr: (billId: string, sig: string, utr: string) => request<{ payment: { id: string; status: "pending"; amountPaise: number; utr: string } }>(`/pay/${billId}/utr${qs({ s: sig })}`, { method: "POST", body: body({ utr }), auth: false }).then((r) => r.payment),
  udhaar: () => request<UdhaarResult>("/udhaar"),
  udhaarPage: () => request<UdhaarPage>("/udhaar"),
  udhaarLedger: (id: string) => request<UdhaarLedger>(`/udhaar/customers/${id}`),
  udhaarRemind: (id: string, channel: "whatsapp" | "call" = "whatsapp", note?: string) => request<{ ok: boolean }>(`/udhaar/customers/${id}/remind`, { method: "POST", body: body({ channel, note }) }),
  udhaarPromise: (id: string, date: string, note?: string) => request<{ date: string }>(`/udhaar/customers/${id}/promise`, { method: "POST", body: body({ date, note }) }),
  udhaarLimit: (id: string, limitPaise: number) => request<{ limitPaise: number }>(`/udhaar/customers/${id}/limit`, { method: "PUT", body: body({ limitPaise }) }),
  udhaarSettings: (b: Partial<UdhaarSettings>) => request<UdhaarSettings>("/udhaar/settings", { method: "PUT", body: body(b) }),
  udhaarRemindOver: (minDays: number) => request<{ customers: { customer: { id: string; name: string; phone?: string | null }; balancePaise: number; ageDays: number }[] }>("/udhaar/remind-over", { method: "POST", body: body({ minDays }) }),
  today: () => request<Today>("/today"),
  todaySummary: () => request<TodaySummary>("/today/summary"),
  jobsList: (p: Record<string, string | undefined> = {}) => request<JobsListResult>(`/jobs-list${qs(p)}`),
  workload: () => request<WorkloadResult>("/workload"),
  setBay: (jobId: string, bay: string | null) => request<{ jobId: string; bay: string | null }>("/workload/bay", { method: "POST", body: body({ jobId, bay }) }),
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
  stockMovements: (p: { type?: string; partId?: string; from?: string; to?: string } = {}) => request<MovementsResult>(`/stock/movements${qs(p)}`),
  stockCounts: () => request<{ counts: { id: string; label: string; status: string; createdAt: string; withDifference: number; parts: number }[] }>("/stock/counts").then((r) => r.counts),
  stockCount: (id: string) => request<{ count: StockCountDoc }>(`/stock/counts/${id}`).then((r) => r.count),
  startStockCount: () => request<{ count: StockCountDoc }>("/stock/counts", { method: "POST", body: body({}) }).then((r) => r.count),
  countLine: (id: string, partId: string, countedQty: number) => request<{ count: StockCountDoc }>(`/stock/counts/${id}/lines`, { method: "PATCH", body: body({ partId, countedQty }) }).then((r) => r.count),
  countAction: (id: string, a: "submit" | "approve" | "recount") => request<{ count: StockCountDoc }>(`/stock/counts/${id}/${a}`, { method: "POST", body: body({}) }).then((r) => r.count),
  catalogue: () => request<Catalogue>("/catalogue"),
  saveLabourRates: (rates: LabourRate[], applyToAll?: boolean) => request<{ rates: LabourRate[]; updated: number }>("/catalogue/labour-rates", { method: "PUT", body: body({ rates, applyToAll }) }),
  service: (id: string) => request<{ service: ServiceDoc }>(`/catalogue/services/${id}`).then((r) => r.service),
  saveService: (id: string | null, b: Partial<Omit<ServiceDoc, "id" | "kit" | "kitTotalPaise" | "usedThisYear" | "lastJob">> & { kit?: { partId: string; qty: number }[] }) =>
    request<{ service: ServiceDoc }>(id ? `/catalogue/services/${id}` : "/catalogue/services", { method: id ? "PATCH" : "POST", body: body(b) }).then((r) => r.service),
  packages: () => request<PackagesResult>("/packages"),
  pkg: (id: string) => request<{ package: PackageDoc; customers: number; topAccount: { contractId: string; name: string; vehicles: number } | null }>(`/packages/${id}`),
  savePackage: (id: string | null, b: Partial<PackageDoc>) => request<{ package: PackageDoc }>(id ? `/packages/${id}` : "/packages", { method: id ? "PATCH" : "POST", body: body(b) }).then((r) => r.package),
  amc: (id: string) => request<AmcDoc>(`/amc/${id}`),
  renewAmc: (id: string) => request<{ contract: { id: string; startsOn: string; endsOn: string } }>(`/amc/${id}/renew`, { method: "POST", body: body({}) }).then((r) => r.contract),
  valuation: () => request<Valuation>("/stock/valuation"),
  supplierSummary: (month?: string) => request<SupplierSummary>(`/suppliers/summary${qs({ month })}`),
  purchaseOrders: (p: { status?: PoStatus; supplierId?: string } = {}) => request<{ orders: PurchaseOrder[] }>(`/purchase-orders${qs(p)}`).then((r) => r.orders),
  purchaseOrder: (id: string) => request<{ order: PurchaseOrder }>(`/purchase-orders/${id}`).then((r) => r.order),
  createPurchaseOrder: (b: { supplierId: string; expectedOn?: string; note?: string; lines: { partId: string; qty: number; ratePaise?: number }[] }) => request<{ order: PurchaseOrder }>("/purchase-orders", { method: "POST", body: body(b) }).then((r) => r.order),
  markPoSent: (id: string, via: "whatsapp" | "phone" | "email" | "other" = "whatsapp") => request<{ order: PurchaseOrder }>(`/purchase-orders/${id}/sent`, { method: "POST", body: body({ via }) }).then((r) => r.order),
  cancelPurchaseOrder: (id: string, reason?: string) => request<{ order: PurchaseOrder }>(`/purchase-orders/${id}/cancel`, { method: "POST", body: body({ reason }) }).then((r) => r.order),
  suppliers: () => request<{ suppliers: Supplier[] }>("/suppliers").then((r) => r.suppliers),
  supplier: (id: string) => request<SupplierDetail>(`/suppliers/${id}`),
  addSupplier: (b: { name: string; phone?: string; gstin?: string; creditDays?: number; contactName?: string; address?: string; about?: string }) => request<{ supplier: Supplier }>("/suppliers", { method: "POST", body: body(b) }).then((r) => r.supplier),
  updateSupplier: (id: string, b: Partial<{ name: string; phone: string | null; gstin: string | null; creditDays: number | null; active: boolean; contactName: string | null; address: string | null; about: string | null }>) => request<{ supplier: Supplier }>(`/suppliers/${id}`, { method: "PATCH", body: body(b) }).then((r) => r.supplier),
  paySupplier: (id: string, b: { amountPaise: number; mode: PayMode; ref?: string; purchaseBillId?: string; tdsPaise?: number; paidOn?: string; note?: string }) => request<{ payment: SupplierPayment }>(`/suppliers/${id}/payments`, { method: "POST", body: body(b) }).then((r) => r.payment),
  purchases: (p: { supplierId?: string; from?: string; to?: string } = {}) => request<{ purchases: PurchaseBill[] }>(`/purchases${qs(p)}`).then((r) => r.purchases),
  purchase: (id: string) => request<{ purchase: PurchaseBill }>(`/purchases/${id}`).then((r) => r.purchase),
  createPurchase: (b: PurchaseInput) => request<{ purchase: PurchaseBill }>("/purchases", { method: "POST", body: body(b) }).then((r) => r.purchase),
  expenseCategories: () => request<{ categories: ExpenseCategory[] }>("/expense-categories").then((r) => r.categories),
  addExpenseCategory: (name: string) => request<{ category: ExpenseCategory }>("/expense-categories", { method: "POST", body: body({ name }) }).then((r) => r.category),
  expenses: (p: { from?: string; to?: string; categoryId?: string } = {}) => request<ExpenseList>(`/expenses${qs(p)}`),
  addExpense: (b: { categoryId: string; amountPaise: number; paidFrom: PaidFrom; paidTo?: string; note?: string; date?: string }) => request<{ expense: Expense }>("/expenses", { method: "POST", body: body(b) }).then((r) => r.expense),
  /** Full form: may answer pendingApproval (manager above the limit) instead of an expense. */
  addExpenseFull: (b: { categoryId: string; amountPaise: number; paidFrom: PaidFrom; paidTo?: string; note?: string; date?: string; gstin?: string; gstPaise?: number; repeat?: boolean }) => request<{ expense?: Expense; pendingApproval?: { requestId: string } }>("/expenses", { method: "POST", body: body(b) }),
  expenseRequests: () => request<{ requests: (ExpenseRequest)[] }>("/expenses/requests").then((r) => r.requests),
  decideExpense: (id: string, approve: boolean) => request<{ approved: boolean }>(`/expenses/requests/${id}/decide`, { method: "POST", body: body({ approve }) }),
  reminderHistory: () => request<{ history: ReminderRow[] }>("/udhaar/reminders").then((r) => r.history),
  remindMany: (customerIds: string[], note?: string) => request<{ sent: number }>("/udhaar/remind-many", { method: "POST", body: body({ customerIds, note }) }),
  createCounterBill: (b: CounterBillInput) => request<{ bill: Bill }>("/bills", { method: "POST", body: body(b) }),
  creditNotes: (billId?: string) => request<{ notes: CreditNoteDoc[] }>(`/credit-notes${billId ? `?billId=${billId}` : ""}`).then((r) => r.notes),
  createCreditNote: (b: { billId: string; reason: "wrong_amount" | "returned" | "duplicate"; lines: { lineId: string; creditPaise: number }[]; mode: "upi" | "cash" | "udhaar"; utr?: string }) => request<{ note: CreditNoteDoc }>("/credit-notes", { method: "POST", body: body(b) }).then((r) => r.note),
  approveCreditNote: (id: string) => request<{ note: CreditNoteDoc }>(`/credit-notes/${id}/approve`, { method: "POST" }).then((r) => r.note),
  advances: () => request<AdvancesPage>("/customer-advances"),
  takeAdvance: (b: { customerId: string; jobId?: string; amountPaise: number; method: "cash" | "upi"; utr?: string; note?: string }) => request<{ advance: AdvanceDoc }>("/customer-advances", { method: "POST", body: body(b) }),
  adjustAdvance: (id: string, billId?: string) => request<{ advance: AdvanceDoc }>(`/customer-advances/${id}/adjust`, { method: "POST", body: body({ billId }) }),
  refundAdvance: (id: string, mode: "cash" | "upi") => request<{ advance: AdvanceDoc }>(`/customer-advances/${id}/refund`, { method: "POST", body: body({ mode }) }),
  claims: () => request<{ claims: ClaimDoc[]; insurers: InsurerDoc[]; steps: string[] }>("/insurance/claims"),
  claim: (id: string) => request<{ claim: ClaimDoc }>(`/insurance/claims/${id}`).then((r) => r.claim),
  createClaim: (b: Record<string, unknown>) => request<{ claim: ClaimDoc }>("/insurance/claims", { method: "POST", body: body(b) }).then((r) => r.claim),
  updateClaim: (id: string, b: Record<string, unknown>) => request<{ claim: ClaimDoc }>(`/insurance/claims/${id}`, { method: "PATCH", body: body(b) }).then((r) => r.claim),
  insurers: () => request<{ insurers: InsurerRow[]; owedPaise: number; openCount: number; openInsurers: number }>("/insurance/insurers"),
  addInsurer: (b: Record<string, unknown>) => request<{ insurer: InsurerDoc }>("/insurance/insurers", { method: "POST", body: body(b) }),
  categoryBoard: () => request<CatBoard>("/expense-categories/board"),
  saveCategory: (id: string | null, b: { name?: string; budgetPaise?: number; hindi?: string }) => id ? request<{ id: string }>(`/expense-categories/${id}`, { method: "PUT", body: body(b) }) : request<{ id: string }>("/expense-categories/add", { method: "POST", body: body(b) }),
  mergeCategories: (fromId: string, intoId: string) => request<{ moved: number }>("/expense-categories/merge", { method: "POST", body: body({ fromId, intoId }) }),
  gstReport: (month: string) => request<GstReport>(`/reports/gst?month=${month}`),
  exportHistory: () => request<{ history: { at: string; month: string; formats: string[]; by: string }[] }>("/reports/export").then((r) => r.history),
  logExport: (b: { month: string; formats: string[]; by: string; kind?: "download" | "share"; email?: string }) => request<{ history: { at: string; month: string; formats: string[]; by: string }[] }>("/reports/export/log", { method: "POST", body: body(b) }),
  addDeposit: (b: { amountPaise: number; slip?: string; date?: string }) => request<{ deposit: { date: string } }>("/cash/deposits", { method: "POST", body: body(b) }),
  deleteExpense: (id: string) => request<null>(`/expenses/${id}`, { method: "DELETE" }),
  cashDay: (date?: string) => request<CashDay>(`/cash/day${qs({ date })}`),
  closeCash: (b: { date?: string; countedPaise: number; note?: string }) => request<{ closing: DailyClosing }>("/cash/close", { method: "POST", body: body(b) }).then((r) => r.closing),
  cashBook: (month?: string) => request<CashBook>(`/cash/book${qs({ month })}`),
  daybook: (date?: string) => request<DayBook>(`/daybook${qs({ date })}`),
  appointments: (p: { from?: string; to?: string; status?: string } = {}) => request<{ appointments: Appointment[] }>(`/appointments${qs(p)}`).then((r) => r.appointments),
  addAppointment: (b: { customerId: string; vehicleId?: string; serviceNote: string; startsAt: string }) => request<{ appointment: Appointment }>("/appointments", { method: "POST", body: body(b) }).then((r) => r.appointment),
  updateAppointment: (id: string, b: Partial<{ vehicleId: string | null; serviceNote: string; startsAt: string; status: "booked"|"confirmed"|"arrived"|"no_show"|"cancelled"; cancelReason: string | null }>) => request<{ appointment: Appointment }>(`/appointments/${id}`, { method: "PATCH", body: body(b) }).then((r) => r.appointment),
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
  vehicles: { id: string; plate: string; make?: string | null; model?: string | null; fuel?: string | null; customerId: string; customerName: string | null; lastJob: { status: string; createdAt: string } | null }[];
  jobs: { id: string; number: number; status: string; complaint: string; createdAt: string; vehicle: { plate: string; make?: string | null; model?: string | null }; customer?: { name: string }; assignee?: string | null; estimatePaise?: number }[];
  customers: { id: string; name: string; phone: string; vehicles: { plate: string; make?: string | null; model?: string | null }[] }[];
  bills: { id: string; number: number; status: string; createdAt: string; totalPaise?: number; paidPaise?: number; customer: { name: string } }[];
}
export interface FeedItem { id: string; tab: "Approvals" | "Payments" | "Staff" | "System"; tone: "approve" | "pay" | "staff" | "sys" | "warn"; icon: string; title: string; note: string; at: string; cta: string; href: string }
export interface Notice { kind: string; title: string; note: string; href: string; count: number; tone: "warn" | "info" | "ok" | "bad" }
