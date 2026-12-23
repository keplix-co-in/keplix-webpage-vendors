import { fireEvent, render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: vi.fn(), push: vi.fn() }), usePathname: () => "/", useSearchParams: () => new URLSearchParams() }));
vi.mock("@/hooks/useMe", () => ({
  useCan: () => () => true,
  useMe: () => ({ data: { permissions: ["reports.view"], user: { name: "T" }, role: { name: "Owner", key: "owner" }, garage: { name: "G" } } }),
}));
const m = vi.hoisted(() => ({ gstReport: vi.fn() }));
vi.mock("@/lib/api", async (orig) => ({ ...(await orig<typeof import("@/lib/api")>()), api: { gstReport: m.gstReport, exportHistory: vi.fn(async () => []), tallyLedgers: vi.fn(async () => ({})) } }));

import Export from "@/app/app/export/page";

const month = (o: object) => ({ gstin: "27ABCDE1234F1Z5", gstType: "regular", name: "G", taxableSalesPaise: 0, invoiceCount: 0, gstCollectedPaise: 0, cgstPaise: 0, sgstPaise: 0, inputCreditPaise: 0, toPayPaise: 0, gstr1: [], hsn: [], creditNoteCount: 0, ...o });
const open = async () => {
  render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><Export /></QueryClientProvider>);
  fireEvent.click(screen.getByRole("button", { name: "GST summary" }));
  await screen.findByText("Input credit");
};

describe("GST summary notes", () => {
  beforeEach(() => m.gstReport.mockReset());
  it("shows credit left, food GST left out and rent that may need reverse charge", async () => {
    m.gstReport.mockResolvedValue(month({ creditLeftPaise: 10800, blockedCreditPaise: 18000, rentNoGstinPaise: 2500000 }));
    await open();
    expect(await screen.findByText(/108.*credit left for next month/)).toBeInTheDocument();
    expect(screen.getByText(/180.*food and drinks is left out/)).toBeInTheDocument();
    expect(screen.getByText(/25,000.*reverse charge/)).toBeInTheDocument();
    expect(screen.getByText(/GSTR-2B/)).toBeInTheDocument();
    const [asked, since] = m.gstReport.mock.calls[0]!;
    expect(since).toBe(asked);
  });
  it("a garage without regular GST sees none of it", async () => {
    m.gstReport.mockResolvedValue(month({ gstType: "unregistered" }));
    await open();
    expect(await screen.findByText("Collected minus input credit")).toBeInTheDocument();
    expect(screen.queryByText(/GSTR-2B/)).toBeNull();
  });
});
