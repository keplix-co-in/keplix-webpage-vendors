import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Lookup } from "@/components/jobflow/Lookup";
import { CloseJob } from "@/components/jobflow/CloseJob";
import { MoneySplit, type SplitText } from "@/components/jobflow/MoneySplit";
import { WorkDoneActions } from "@/components/jobflow/Actions";
import { JobSteps } from "@/components/steps";
import { APPROVAL_TEXT, approvalOf, balancePaise, billTotals, canClose, lookupKind, lookupQuery, lookupReady, udhaarProblem } from "@/lib/jobflow";
import { steps } from "@/lib/steps";

vi.mock("next/link", () => ({ default: ({ children, href, ...rest }: { children: React.ReactNode; href: string }) => <a href={href} {...rest}>{children}</a> }));
vi.mock("@/lib/steps", async (orig) => ({ ...(await orig<typeof import("@/lib/steps")>()), steps: { lookup: vi.fn() } }));

const wrap = (ui: React.ReactElement) => render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>{ui}</QueryClientProvider>);

describe("lookup box (plate or phone)", () => {
  it("tells a plate from a phone number and cleans both", () => {
    expect(lookupKind("mh 12 ab 1234")).toBe("plate");
    expect(lookupKind("98110 22457")).toBe("phone");
    expect(lookupQuery("mh 12-ab 1234")).toBe("MH12AB1234");
    expect(lookupQuery("+91 98110 22457")).toBe("9811022457");
    expect(lookupReady("MH12")).toBe(false);
    expect(lookupReady("98110 224")).toBe(false);
    expect(lookupReady("98110 22457")).toBe(true);
  });
  it("fills in an existing customer and car when a plate is typed", async () => {
    vi.mocked(steps.lookup).mockResolvedValue({ customer: { id: "c1", name: "Neha Gupta", phone: "98110 22457" }, vehicles: [{ id: "v1", plate: "HR26EB1092", make: "Hyundai", model: "Creta", fuel: "diesel" }] });
    const onChange = vi.fn();
    wrap(<Lookup onChange={onChange} />);
    fireEvent.change(screen.getByLabelText("Number plate or phone number"), { target: { value: "hr 26 eb 1092" } });
    expect(await screen.findByText("Existing customer")).toBeInTheDocument();
    expect(steps.lookup).toHaveBeenCalledWith("HR26EB1092");
    await waitFor(() => expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ customer: expect.objectContaining({ id: "c1" }), vehicle: expect.objectContaining({ id: "v1" }), isNew: false })));
  });
  it("shows a car picker when a phone number has several cars", async () => {
    vi.mocked(steps.lookup).mockResolvedValue({ customer: { id: "c1", name: "Neha Gupta" }, vehicles: [{ id: "v1", plate: "HR26EB1092", make: "Hyundai", model: "Creta" }, { id: "v2", plate: "DL8CAF4421", make: "Maruti", model: "Swift" }] });
    wrap(<Lookup onChange={() => undefined} />);
    fireEvent.change(screen.getByLabelText("Number plate or phone number"), { target: { value: "98110 22457" } });
    expect(await screen.findByText("Neha Gupta has 2 cars on this number. Pick one:")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Add a new car/ })).toBeInTheDocument();
  });
  it("asks for the customer and car when nothing is found", async () => {
    vi.mocked(steps.lookup).mockResolvedValue({ customer: null, vehicles: [] });
    const onChange = vi.fn();
    wrap(<Lookup onChange={onChange} />);
    fireEvent.change(screen.getByLabelText("Number plate or phone number"), { target: { value: "HR70AC5518" } });
    expect(await screen.findByText(/New car, not in your records yet/)).toBeInTheDocument();
    await waitFor(() => expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ isNew: true, customer: null })));
  });
});

describe("close is locked until the balance is 0", () => {
  it("balance and canClose", () => {
    const s = { cash: 100_000, upi: 0, card: 0, udhaar: 0 };
    expect(balancePaise(448_400, s)).toBe(348_400);
    expect(canClose(448_400, s)).toBe(false);
    expect(canClose(448_400, { cash: 148_400, upi: 200_000, card: 0, udhaar: 100_000 })).toBe(true);
    expect(canClose(0, { cash: 0, upi: 0, card: 0, udhaar: 0 })).toBe(false);
  });
  it("the Close job button is disabled with a note, then enabled at balance 0", () => {
    const onClose = vi.fn();
    const { rerender } = render(<CloseJob total={1000_00} split={{ cash: 400_00, upi: 0, card: 0, udhaar: 0 }} hasBill busy={false} onClose={onClose} />);
    const btn = screen.getByRole("button", { name: /Close job/ });
    expect(btn).toBeDisabled();
    expect(screen.getByText("Close is locked until the bill is paid or marked pay later")).toBeInTheDocument();
    expect(screen.getByText("Paid ₹400 · Pay later ₹0 · balance ₹600")).toBeInTheDocument();
    rerender(<CloseJob total={1000_00} split={{ cash: 400_00, upi: 0, card: 0, udhaar: 600_00 }} hasBill busy={false} onClose={onClose} />);
    expect(screen.getByRole("button", { name: /Close job/ })).toBeEnabled();
    expect(screen.getByText("Paid ₹400 · Pay later ₹600 · balance ₹0")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Close job/ }));
    expect(onClose).toHaveBeenCalled();
  });
  it("stays locked when there is no bill yet", () => {
    render(<CloseJob total={0} split={{ cash: 0, upi: 0, card: 0, udhaar: 0 }} hasBill={false} onClose={() => undefined} />);
    expect(screen.getByRole("button", { name: /Close job/ })).toBeDisabled();
  });
});

describe("Pay later needs a due date", () => {
  const ud = { cash: 0, upi: 0, card: 0, udhaar: 100_000 };
  it("rule: no date and past dates are problems, a future date is fine, no pay later needs none", () => {
    expect(udhaarProblem(ud, "", "2026-12-13")).toMatch(/Pick the date/);
    expect(udhaarProblem(ud, "2026-12-01", "2026-12-13")).toMatch(/past/);
    expect(udhaarProblem(ud, "2026-12-20", "2026-12-13")).toBeNull();
    expect(udhaarProblem({ ...ud, udhaar: 0 }, "", "2026-12-13")).toBeNull();
  });
  it("the payment box asks for the date once pay later is above 0", () => {
    const text: SplitText = { cash: "0", upi: "0", card: "0", udhaar: "1000" };
    render(<MoneySplit text={text} onChange={() => undefined} total={1000_00} dueDate="" onDue={() => undefined} customer="Neha Gupta" problem={udhaarProblem({ cash: 0, upi: 0, card: 0, udhaar: 100_000 }, "", "2026-12-13")} />);
    expect(screen.getByLabelText("Pay by (due date)")).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent("Pick the date");
    expect(screen.getByText("₹1,000 goes to pay later for Neha Gupta")).toBeInTheDocument();
  });
  it("no due-date box while pay later is 0", () => {
    render(<MoneySplit text={{ cash: "500", upi: "0", card: "0", udhaar: "0" }} onChange={() => undefined} total={1000_00} dueDate="" onDue={() => undefined} />);
    expect(screen.queryByLabelText("Pay by (due date)")).toBeNull();
    expect(screen.getByText("₹500 still to pay")).toBeInTheDocument();
  });
});

describe("a mechanic does not see the bill", () => {
  it("mechanic: only 'Work done · tell the counter'", () => {
    render(<WorkDoneActions canBill={false} isMech onWorkDone={() => undefined} />);
    expect(screen.getByRole("button", { name: /Work done · tell the counter/ })).toBeInTheDocument();
    expect(screen.queryByText(/go to bill/)).toBeNull();
    expect(screen.queryByText(/Bill:/)).toBeNull();
  });
  it("owner or manager: 'Work done · go to bill'", () => {
    render(<WorkDoneActions canBill isMech={false} onWorkDone={() => undefined} waHref="https://wa.me/919811022457" />);
    expect(screen.getByRole("button", { name: /Work done · go to bill/ })).toBeInTheDocument();
    expect(screen.getByText("Send updates on WhatsApp")).toBeInTheDocument();
  });
  it("accountant: told the bill is not in their role", () => {
    render(<WorkDoneActions canBill={false} isMech={false} onWorkDone={() => undefined} />);
    expect(screen.getByText("Bill: not in your role")).toBeInTheDocument();
    expect(screen.queryByRole("button")).toBeNull();
  });
});

describe("estimate lines and totals", () => {
  it("reads the four approval states and maps older servers", () => {
    expect(APPROVAL_TEXT.call).toBe("Approved on call");
    expect(approvalOf({ approval: "whatsapp" })).toBe("whatsapp");
    expect(approvalOf({ approved: true })).toBe("whatsapp");
    expect(approvalOf({ rejected: true })).toBe("declined");
    expect(approvalOf({})).toBe("pending");
  });
  it("bills only approved lines and shares the discount before tax", () => {
    const lines = [
      { kind: "part", qty: 1, unitPaise: 240_000, gstRate: 18, approval: "whatsapp" },
      { kind: "labour", qty: 2, unitPaise: 40_000, gstRate: 18, approval: "call" },
      { kind: "part", qty: 1, unitPaise: 90_000, gstRate: 18, approval: "pending" },
      { kind: "part", qty: 1, unitPaise: 50_000, gstRate: 18, approval: "declined" },
    ];
    const t = billTotals(lines, 0, true);
    expect(t.parts).toBe(240_000); expect(t.labour).toBe(80_000); expect(t.taxable).toBe(320_000);
    expect(t.cgst + t.sgst).toBe(57_600); expect(t.total).toBe(377_600);
    expect(billTotals(lines, 20_000, true).taxable).toBe(300_000);
    expect(billTotals(lines, 0, false).total).toBe(320_000);
  });
});

describe("step bar", () => {
  it("has 4 steps and no health check, extra work or QC", () => {
    render(<JobSteps jobId="j1" active="work" />);
    const nav = screen.getByRole("navigation", { name: "Job steps" });
    expect(nav).toHaveTextContent("New job & check-in");
    expect(nav).toHaveTextContent("Estimate & work");
    expect(nav).toHaveTextContent("Bill");
    expect(nav).toHaveTextContent("Handover");
    expect(nav.querySelectorAll("ol > li").length).toBe(1 + 4);
    for (const gone of ["Health", "Extra", "Quality"]) expect(nav).not.toHaveTextContent(gone);
    expect(screen.getByText("Estimate & work").closest("[aria-current]")).toHaveAttribute("aria-current", "step");
  });
});
