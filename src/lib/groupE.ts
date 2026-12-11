import { request, body, qs, type Appointment, type Customer } from "@/lib/api";

/** Group E API (customers, appointments, pickup, warranty, online booking). */
export interface CustomerRow extends Customer {
  visitCount: number; lastVisitAt: string | null; since: string; fleet: boolean; totalSpentPaise?: number;
}
export interface CustomerList { customers: CustomerRow[]; total: number; counts: { all: number; recent: number; fleet: number; udhaar?: number } }
export interface ImportRow { row: number; name: string; phone: string; plate: string; car: string; status: "ok" | "duplicate" | "invalid"; reason: string | null }
export interface ImportResult { dryRun: boolean; created: number; summary: { total: number; ok: number; duplicate: number; invalid: number }; preview: ImportRow[] }
export interface CustomerFull extends Customer {
  since: string; area?: string | null; language?: string | null; whatsappOk?: boolean; whatsappOkAt?: string | null;
  jobs?: (NonNullable<Customer["jobs"]>[number] & { mechanic?: string | null; amountPaise?: number })[];
  bills?: { id: string; number: number; status: string; totalPaise: number; paidPaise: number; issuedAt: string }[];
}
export interface Slot { time: string; startsAt: string; capacity: number; booked: number; free: number }
export interface Slots { date: string; open: boolean; reason: string | null; capacity: number; slots: Slot[] }
export type ApptFull = Appointment & {
  number?: number | null; kind?: string; pickupNeeded?: boolean; pickupAddress?: string | null; customerNote?: string | null;
  sendWhatsapp?: boolean; remindDayBefore?: boolean; createdAt?: string; bookedBy?: string | null; pickupFeePaise?: number;
  history?: { jobs: number; noShows: number; udhaarPaise?: number };
  pickupRun?: { id: string; address: string; windowStart: string; windowEnd: string; status: string; feePaise?: number } | null;
};
export interface Run {
  id: string; n: number; kind: "pickup" | "drop"; status: string; address: string; from: string; to: string; driverId: string | null; driverName: string | null;
  customer: { id: string; name: string; phone?: string | null } | null; vehicle: { id: string; plate: string } | null; feePaise?: number;
}
export interface PickupDay {
  date: string; dbReady: boolean; runs: Run[]; drivers: { id: string; name: string }[];
  summary: { runs: number; pickups: number; drops: number; left: number; driversOut: string[]; feesPaise?: number };
  settings: { oneWayPaise?: number; bothWaysPaise?: number; freeAbovePaise?: number; defaultDriverId: string | null };
}
export interface Warranty {
  terms: { labourDays: number; partMonths: number };
  summary: { underWarranty: number; expiringSoon: number; comebacks: number; jobs30: number; comebackPercent: number; comebackCostPaise?: number };
  warranties: { jobId: string; jobNumber: number; item: string; kind: string; terms: string; plate: string | null; customer: { name: string }; givenAt: string; expiresAt: string; daysLeft: number }[];
  comebacks: { jobId: string; jobNumber: number; originalJobId: string; originalNumber: number; issue: string; note: string | null; plate: string | null; mechanic: string | null; daysAfter: number; costPaise?: number }[];
}
export interface BookingSettings {
  enabled: boolean; services: { name: string; time: string; online: boolean }[]; slotMinutes: number; carsPerSlot: number; advanceDays: number;
  noticeHours: number; autoConfirm: boolean; hours: ({ open: string; close: string } | null)[]; holidays: { date: string; label: string }[];
}
export interface BookingView { settings: BookingSettings; garage: { name: string; city: string; slug: string }; canEdit: boolean }

export const apiE = {
  customerList: (p: { q?: string; filter?: string }) => request<CustomerList>(`/customers${qs(p)}`),
  customerFull: (id: string) => request<{ customer: CustomerFull }>(`/customers/${id}`).then((r) => r.customer),
  patchCustomer: (id: string, b: Partial<{ notes: string | null; area: string | null; language: string | null; whatsappOk: boolean }>) => request<{ customer: Customer }>(`/customers/${id}`, { method: "PATCH", body: body(b) }),
  importCustomers: (rows: { name: string; phone: string; plate?: string; car?: string }[], dryRun: boolean) => request<ImportResult>("/customers/import", { method: "POST", body: body({ rows, dryRun }) }),
  slots: (date: string) => request<Slots>(`/appointments/slots${qs({ date })}`),
  appointment: (id: string) => request<{ appointment: ApptFull }>(`/appointments/${id}`).then((r) => r.appointment),
  bookAppointment: (b: Record<string, unknown>) => request<{ appointment: ApptFull }>("/appointments", { method: "POST", body: body(b) }).then((r) => r.appointment),
  pickup: (date?: string) => request<PickupDay>(`/pickup${qs({ date })}`),
  patchRun: (id: string, b: { driverId?: string | null; status?: string }) => request(`/pickup/${id}`, { method: "PATCH", body: body(b) }),
  pickupSettings: (b: Record<string, unknown>) => request("/pickup-settings", { method: "PUT", body: body(b) }),
  warranty: () => request<Warranty>("/warranty"),
  booking: () => request<BookingView>("/booking-settings"),
  saveBooking: (b: Partial<BookingSettings>) => request<{ settings: BookingSettings }>("/booking-settings", { method: "PUT", body: body(b) }),
};

export interface PublicBook { garage: { name: string; city: string; phone: string }; enabled: boolean; services: { name: string; time: string }[]; advanceDays: number; noticeHours: number; autoConfirm: boolean }
export interface PublicSlots { date: string; open: boolean; reason: string | null; slots: { time: string; startsAt: string; free: number }[] }
export const publicBook = {
  info: (slug: string) => request<PublicBook>(`/public/book/${slug}`, { auth: false }),
  slots: (slug: string, date: string) => request<PublicSlots>(`/public/book/${slug}/slots${qs({ date })}`, { auth: false }),
  book: (slug: string, b: Record<string, unknown>) => request<{ booked: boolean; confirmed: boolean; id: string }>(`/public/book/${slug}`, { method: "POST", body: body(b), auth: false }),
};
