import { render, screen, fireEvent } from "@testing-library/react";
import { vi } from "vitest";
import type { ReactNode } from "react";

vi.mock("next/link", () => ({ default: ({ children, href }: { children: ReactNode; href: string }) => <a href={href}>{children}</a> }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), replace: vi.fn() }) }));
import { PricingTable } from "@/components/marketing/PricingTable";
import { withGstPaise } from "@/components/marketing/plans";
import { formatPaise } from "@/lib/money";
import { StaffLoginForm } from "@/components/auth/StaffLoginForm";

it("pricing toggles to yearly per-month price and billed total", () => {
  render(<PricingTable />);
  expect(screen.getByText("₹499")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: /Yearly/ }));
  expect(screen.getByText("₹416")).toBeTruthy();
  expect(screen.getByText(/Billed ₹4,990 a year/)).toBeTruthy();
});
it("GST example for Business is 1,178.82", () => { expect(formatPaise(withGstPaise(99900))).toBe("₹1,178.82"); });
it("staff login tells staff to ask the owner for a forgotten PIN and fills dots from the keypad", () => {
  render(<StaffLoginForm />);
  expect(screen.getByText("Forgot PIN? Ask the owner.")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "1" }));
  expect(screen.getByRole("img", { name: /1 of 6/ })).toBeTruthy();
});
