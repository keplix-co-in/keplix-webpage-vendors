import { request, body, qs, type Appointment, type Customer } from "@/lib/api";

/** Group E API (customers, appointments, online booking). */
export interface CustomerRow extends Customer {
  visitCount: number; lastVisitAt: string | null; since: string; totalSpentPaise?: number;
  type?: "person" | "company"; companyName?: string | null; gstin?: string | null;
}
export interface CustomerList { customers: CustomerRow[]; total: number; counts: { all: number; recent: number; company: number; udhaar?: number } }
export type ConsentBasis = "own_customers" | "customer_agreed" | "legal_duty";
export interface Statement {
  customer: { id: string; name: string; phone: string; type?: string; companyName?: string | null; gstin?: string | null }; from: string | null; to: string | null;
  lines: { date: string; kind: "bill" | "payment"; ref: string; method?: string; debitPaise: number; creditPaise: number; balancePaise: number }[];
  totalPaise: number; paidPaise: number; duePaise: number;
}
export interface ImportRow { row: number; name: string; phone: string; plate: string; car: string; status: "ok" | "duplicate" | "invalid"; reason: string | null }
export interface ImportResult { dryRun: boolean; created: number; summary: { total: number; ok: number; duplicate: number; invalid: number }; preview: ImportRow[] }
export interface CustomerFull extends Customer {
  since: string; area?: string | null; language?: string | null; whatsappOk?: boolean; whatsappOkAt?: string | null;
  jobs?: (NonNullable<Customer["jobs"]>[number] & { mechanic?: string | null; amountPaise?: number })[];
  bills?: { id: string; number: number; status: string; totalPaise: number; paidPaise: number; issuedAt: string }[];
  type?: "person" | "company"; companyName?: string | null; gstin?: string | null; contactName?: string | null; contactPhone?: string | null;
  street?: string | null; city?: string | null; state?: string | null; pincode?: string | null;
  complaints?: { id: string; no: string; text: string; workType?: string; status: string; createdAt: string; jobLabel?: string }[];
}
export interface Slot { time: string; startsAt: string; capacity: number; booked: number; free: number }
export interface Slots { date: string; open: boolean; reason: string | null; capacity: number; slots: Slot[] }
export type ApptFull = Appointment & {
  number?: number | null; kind?: string; pickupNeeded?: boolean; pickupAddress?: string | null; customerNote?: string | null;
  sendWhatsapp?: boolean; remindDayBefore?: boolean; createdAt?: string; bookedBy?: string | null; pickupFeePaise?: number;
  history?: { jobs: number; noShows: number; udhaarPaise?: number };
};
export interface BookingSettings {
  enabled: boolean; services: { name: string; time: string; online: boolean }[]; slotMinutes: number; carsPerSlot: number; advanceDays: number;
  noticeHours: number; autoConfirm: boolean; hours: ({ open: string; close: string } | null)[]; holidays: { date: string; label: string }[];
}
export interface BookingView { settings: BookingSettings; garage: { name: string; city: string; slug: string }; canEdit: boolean }

export const apiE = {
  customerList: (p: { q?: string; filter?: string }) => request<CustomerList>(`/customers${qs(p)}`),
  customerFull: (id: string) => request<{ customer: CustomerFull }>(`/customers/${id}`).then((r) => r.customer),
  patchCustomer: (id: string, b: Partial<{ name: string; phone: string; notes: string | null; area: string | null; language: string | null; whatsappOk: boolean; type: "person" | "company"; companyName: string | null; gstin: string | null; contactName: string | null; contactPhone: string | null; street: string | null; city: string | null; state: string | null; pincode: string | null }>) => request<{ customer: Customer }>(`/customers/${id}`, { method: "PATCH", body: body(b) }),
  importCustomers: (rows: { name: string; phone: string; plate?: string; car?: string }[], dryRun: boolean, consentBasis?: ConsentBasis) => request<ImportResult>("/customers/import", { method: "POST", body: body({ rows, dryRun, ...(consentBasis ? { consentBasis } : {}) }) }),
  statement: (id: string, p: { from?: string; to?: string } = {}) => request<Statement>(`/customers/${id}/statement${qs(p)}`),
  slots: (date: string) => request<Slots>(`/appointments/slots${qs({ date })}`),
  appointment: (id: string) => request<{ appointment: ApptFull }>(`/appointments/${id}`).then((r) => r.appointment),
  bookAppointment: (b: Record<string, unknown>) => request<{ appointment: ApptFull }>("/appointments", { method: "POST", body: body(b) }).then((r) => r.appointment),
  booking: () => request<BookingView>("/booking-settings"),
  saveBooking: (b: Partial<BookingSettings>) => request<{ settings: BookingSettings }>("/booking-settings", { method: "PUT", body: body(b) }),
};

export interface PublicBook { garage: { name: string; city: string; phone: string; address?: string | null }; enabled: boolean; services: { name: string; time: string }[]; advanceDays: number; noticeHours: number; autoConfirm: boolean }
export interface PublicSlots { date: string; open: boolean; reason: string | null; slots: { time: string; startsAt: string; free: number }[] }
export interface PublicBooked { booked: boolean; already: boolean; confirmed: boolean; id: string; ref: string; service: string; plate: string | null; when: string; garage: { name: string; city: string; phone: string; address: string | null } }
export const publicBook = {
  info: (slug: string) => request<PublicBook>(`/public/book/${slug}`, { auth: false }),
  slots: (slug: string, date: string) => request<PublicSlots>(`/public/book/${slug}/slots${qs({ date })}`, { auth: false }),
  book: (slug: string, b: Record<string, unknown>) => request<PublicBooked>(`/public/book/${slug}`, { method: "POST", body: body(b), auth: false }),
};

// ---------------------------------------------------------------- customers area (reminders, message preview, groups, duplicates, complaints, reviews)
type J = Record<string, any>;  
const put = <T,>(p: string, b: object) => request<T>(p, { method: "PUT", body: body(b) });
const post = <T,>(p: string, b: object = {}) => request<T>(p, { method: "POST", body: body(b) });
export interface WaItem { customerId: string; name: string; text: string; link: string | null; vehicleId?: string }
export interface WaSend { items: WaItem[]; skipped: { name: string; reason: string }[] }
export const apiC = {
  vehicle: (id: string) => request<J>(`/crm/vehicles/${id}`),
  patchVehicle: (id: string, b: Partial<{ variant: string | null; year: number | null; gearbox: string | null; vin: string | null; engineNo: string | null }>) => request<J>(`/vehicles/${id}`, { method: "PATCH", body: body(b) }),
  vehicleDocs: (id: string, docs: { name: string; expiresOn: string | null }[]) => put<J>(`/crm/vehicles/${id}/docs`, { docs }),
  reminders: () => request<J>("/crm/reminders"),
  sendReminders: (vehicleIds: string[]) => post<WaSend>("/crm/reminders/send", { vehicleIds }),
  rules: () => request<J>("/crm/reminder-rules"),
  saveRules: (b: object) => put<J>("/crm/reminder-rules", b),
  previewMessage: (b: { key: string; customerId: string; vehicleId?: string }) => post<{ key: string; name: string; text: string; optedOut: boolean; phone: string; waBase: string | null }>("/crm/messages/preview", b),
  segmentMembers: (key: string) => request<{ members: { id: string; name: string; phone: string; lastVisit: string | null; vehicles: number }[] }>(`/crm/segments/${key}/members`),
  duplicates: () => request<{ groups: J[] }>("/crm/duplicates"),
  compare: (a: string, b: string) => request<J>(`/crm/duplicates/compare${qs({ a, b })}`),
  notSame: (a: string, b: string) => post("/crm/duplicates/not-same", { a, b }),
  merge: (b: object) => post("/crm/duplicates/merge", b),
  segments: () => request<J>("/crm/segments"),
  previewSegment: (rules: object[]) => post<{ count: number }>("/crm/segments/preview", { rules }),
  saveSegment: (b: object) => post<J>("/crm/segments", b),
  deleteSegment: (key: string) => request(`/crm/segments/${key}`, { method: "DELETE" }),
  complaints: () => request<J>("/crm/complaints"),
  addComplaint: (b: object) => post("/crm/complaints", b),
  updateComplaint: (id: string, b: { status?: "Open" | "In progress" | "Resolved"; ownerId?: string }) => request(`/crm/complaints/${id}`, { method: "PATCH", body: body(b) }),
  reviews: () => request<J>("/crm/reviews"),
  requestReviews: (jobIds: string[]) => post<WaSend>("/crm/reviews/request", { jobIds }),
  followUp: (id: string) => post(`/crm/reviews/${id}/follow-up`),
};
export const publicCrm = {
  status: (t: string) => request<J>(`/public/status/${t}`, { auth: false }),
  review: (t: string) => request<J>(`/public/review/${t}`, { auth: false }),
  sendReview: (t: string, b: object) => request(`/public/review/${t}`, { method: "POST", body: body(b), auth: false }),
  udhaar: (t: string) => request<J>(`/public/udhaar/${t}`, { auth: false }),
};
