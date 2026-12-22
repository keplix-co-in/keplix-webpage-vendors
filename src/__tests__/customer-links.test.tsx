import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { vi, it, expect, beforeEach } from "vitest";
import type { ReactNode } from "react";

vi.mock("next/link", () => ({ default: ({ children, href }: { children: ReactNode; href: string }) => <a href={href}>{children}</a> }));
const req = vi.fn();
const publicBill = vi.fn();
vi.mock("@/lib/api", async (orig) => ({ ...(await orig<typeof import("@/lib/api")>()), request: (...a: unknown[]) => req(...a), api: { publicBill: (...a: unknown[]) => publicBill(...a), submitUtr: vi.fn() } }));
import { PublicEstimate, selectedTotals } from "@/components/PublicSteps";
import { PayView } from "@/components/PayView";
import { BookDone, ics } from "@/components/customer/BookDone";
import CustomerPrivacy from "@/app/customer-privacy/page";

const wrap = (ui: ReactNode) => render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>{ui}</QueryClientProvider>);
beforeEach(() => { req.mockReset(); publicBill.mockReset(); });

const est = { garage: "Sharma Auto Works", garageInfo: { city: "Gurugram", address: "Plot 21", phone: "9810000000" }, jobNumber: 1184, vehicle: { plate: "HR26EB1092", make: "Hyundai", model: "Creta" }, customer: "Neha", status: "sent", customerNote: null, totals: { discountPaise: 0, regular: true },
  lines: [{ id: "l1", name: "Front brake pads", kind: "part", qty: 1, unitPaise: 240000, gstRate: 18, optional: false, rejected: false }, { id: "l2", name: "Wiper blades", kind: "part", qty: 1, unitPaise: 70000, gstRate: 18, optional: true, rejected: false }] };

it("estimate totals follow the lines still approved, with GST per line", () => {
  expect(selectedTotals(est.lines, new Set(), 0, true)).toMatchObject({ gross: 310000, tax: 55800, total: 365800 });
  expect(selectedTotals(est.lines, new Set(["l2"]), 0, true)).toMatchObject({ gross: 240000, total: 283200 });
  expect(selectedTotals(est.lines, new Set(["l1", "l2"]), 0, true).total).toBe(0);
  expect(selectedTotals(est.lines, new Set(), 10000, false).total).toBe(300000);
});

it("estimate page sends an answer for every line (Approve and No)", async () => {
  req.mockImplementation((path: string) => (path.endsWith("/respond") ? Promise.resolve({ ok: true }) : Promise.resolve(est)));
  wrap(<PublicEstimate token="tok" />);
  await screen.findByText("Estimate for your Hyundai Creta");
  fireEvent.click(screen.getAllByRole("button", { name: "No" })[1]!);
  fireEvent.click(screen.getByRole("button", { name: /Approve selected/ }));
  await waitFor(() => expect(req.mock.calls.some((c) => String(c[0]).endsWith("/respond"))).toBe(true));
  const call = req.mock.calls.find((c) => String(c[0]).endsWith("/respond"))!;
  expect(JSON.parse(call[1].body)).toEqual({ approvedLineIds: ["l1"], rejectedLineIds: ["l2"] });
  expect(call[1].auth).toBe(false);
});

it("estimate page shows a plain message for an expired link", async () => {
  req.mockRejectedValue(new Error("This link has expired. Please ask the garage to send it again."));
  wrap(<PublicEstimate token="old" />);
  expect(await screen.findByText(/has expired/)).toBeTruthy();
});

const bill = { garage: { name: "Sharma Auto Works", phone: "9810000000", city: "Gurugram" }, customerName: "Neha", vehicle: { plate: "HR26EB1092" }, declined: [], upiUri: "upi://pay?pa=g@upi&am=1.00", upiAmountPaise: 118,
  bill: { id: "b1", number: 412, status: "issued", issuedAt: "2026-12-09T10:00:00Z", subtotalPaise: 100, taxPaise: 18, totalPaise: 118, paidPaise: 0, balancePaise: 118, lines: [], cgstPaise: 9, sgstPaise: 9 }, lastPayment: null };
it("a reported UTR shows Waiting, never Paid, and keeps the fix link", async () => {
  publicBill.mockResolvedValue({ ...bill, pendingPayment: { utrLast4: "0281", amountPaise: 118, at: "2026-12-09T11:32:00Z" } });
  wrap(<PayView billId="b1" sig="s" />);
  expect(await screen.findByText("Waiting for the garage to confirm")).toBeTruthy();
  expect(screen.queryByText("Payment confirmed")).toBeNull();
  expect(screen.getByText("ending 0281")).toBeTruthy();
  expect(screen.getByText("I typed the wrong UTR. Fix it")).toBeTruthy();
  fireEvent.click(screen.getByText("I typed the wrong UTR. Fix it"));
  expect(await screen.findByLabelText(/12-digit UTR/)).toBeTruthy();
});
it("a bill already paid by UPI does not ask for the same money again while the garage checks", async () => {
  publicBill.mockResolvedValue({ ...bill, pendingPayment: { utrLast4: "0281", amountPaise: 118, at: "2026-12-09T11:32:00Z" } });
  wrap(<PayView billId="b1" sig="s" />);
  await screen.findByText("Waiting for the garage to confirm");
  expect(screen.queryByText(/with any UPI app/)).toBeNull();
  fireEvent.click(screen.getByText("I typed the wrong UTR. Fix it"));
  expect(await screen.findByLabelText(/12-digit UTR/)).toBeTruthy();
  expect(screen.queryByText(/with any UPI app/)).toBeNull();
});
it("a part payment being checked still lets the customer pay the rest", async () => {
  publicBill.mockResolvedValue({ ...bill, pendingPayment: { utrLast4: "0281", amountPaise: 50, at: "2026-12-09T11:32:00Z" } });
  wrap(<PayView billId="b1" sig="s" />);
  expect(await screen.findByText(/with any UPI app/)).toBeTruthy();
});
it("a confirmed bill shows the receipt card", async () => {
  publicBill.mockResolvedValue({ ...bill, bill: { ...bill.bill, paidPaise: 118, balancePaise: 0 }, lastPayment: { utrLast4: "0281", method: "upi", at: "2026-12-09T11:42:00Z" } });
  wrap(<PayView billId="b1" sig="s" />);
  expect(await screen.findByText("Payment confirmed")).toBeTruthy();
});

it("booking confirmation shows the request number and a calendar file", () => {
  const b = { booked: true, already: false, confirmed: false, id: "abcd1234", ref: "BK-1234", service: "Brake check", plate: "HR26EB1092", when: "2026-12-10T04:30:00.000Z", garage: { name: "Sharma Auto Works", city: "Gurugram", phone: "9810000000", address: "Plot 21" } };
  render(<BookDone b={b} phone="9811022457" />);
  expect(screen.getByText("Booking requested")).toBeTruthy();
  expect(screen.getByText("BK-1234")).toBeTruthy();
  expect(screen.getByText("Waiting for garage")).toBeTruthy();
  expect(ics(b)).toContain("DTSTART:20261210T043000Z");
  expect(screen.getByRole("link", { name: "Call the garage" }).getAttribute("href")).toBe("tel:9810000000");
});

it("privacy note says what is kept and why, and never says Garage OS", () => {
  const { container } = render(<CustomerPrivacy />);
  expect(screen.getByText("How the garage uses your details")).toBeTruthy();
  expect(container.textContent).not.toMatch(/Garage OS/i);
});
