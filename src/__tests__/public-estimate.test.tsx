import { screen, fireEvent, waitFor } from "@testing-library/react";
import { it, expect, vi } from "vitest";
import { renderAs } from "@/test/renderAs";
import { PublicEstimate } from "@/components/PublicSteps";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), replace: vi.fn() }) }));

const line = (id: string, name: string, approved: boolean) => ({ id, name, kind: "labour", qty: 1, unitPaise: 10000, gstRate: 18, optional: false, rejected: false, approved });
const estimate = {
  garage: "G", garageInfo: { city: null, address: null, phone: null }, jobNumber: 1, vehicle: { plate: "MH12AB1234" }, customer: "Ravi",
  status: "sent", customerNote: null, lines: [line("a", "Oil change", true), line("b", "Brake pads", false)], totals: { discountPaise: 0, regular: false },
};

it("work already agreed shows Approved and is never sent as No", async () => {
  const { reqs } = renderAs(<PublicEstimate token="t" />, [], { data: [[/POST .*respond/, { ok: true }], [/public\/estimate/, estimate]] });
  await screen.findByText("Oil change");
  expect(screen.queryByRole("group", { name: "Oil change: approve or no" })).toBeNull();
  expect(screen.getByText("Approved")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "No" }));
  fireEvent.click(screen.getByRole("button", { name: "Send: no extra work" }));
  await waitFor(() => expect(JSON.stringify(reqs)).toContain("rejectedLineIds"));
  const sent = JSON.stringify(reqs).replace(/\\/g, "");
  expect(sent).toContain('"approvedLineIds":[]');
  expect(sent).toContain('"rejectedLineIds":["b"]');
});
