import { act, fireEvent, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { renderAs } from "@/test/renderAs";
import UdhaarPage from "@/app/u/[token]/page";

vi.mock("next/link", () => ({ default: ({ children, href }: { children: React.ReactNode; href: string }) => <a href={href}>{children}</a> }));

const base = { customer: "Sanjay Bansal", vehicle: null, owedPaise: 1250000, oldestDays: 41, history: [] };
const garage = { name: "Sharma Auto Works", city: "Gurugram", address: null, phone: "9810000000", upiId: "sharma@okicici", upiName: null };
const open = async (over: object, top: object = {}) => {
  const params = Promise.resolve({ token: "tok" });
  await act(async () => { renderAs(<UdhaarPage params={params} />, [], { data: [[/public\/udhaar/, { ...base, ...top, garage: { ...garage, ...over } }]] }); });
  await screen.findByText("Your account with us");
};

it("part payment with no amount yet asks for the amount and does not say the garage has no UPI ID", async () => {
  await open({});
  fireEvent.click(screen.getByRole("button", { name: "Part payment" }));
  expect(screen.queryByText(/has not added a UPI ID/)).toBeNull();
  expect((screen.getByRole("button", { name: "Type the amount to pay" }) as HTMLButtonElement).disabled).toBe(true);
  fireEvent.change(screen.getByLabelText(/Amount in rupees/), { target: { value: "5,000" } });
  expect(screen.getByRole("link", { name: /Pay ₹5,000.* by UPI/ }).getAttribute("href")).toContain("am=5000.00");
});

it("never asks for more than is owed", async () => {
  await open({});
  fireEvent.click(screen.getByRole("button", { name: "Part payment" }));
  fireEvent.change(screen.getByLabelText(/Amount in rupees/), { target: { value: "99999" } });
  expect(screen.getByRole("link", { name: /by UPI/ }).getAttribute("href")).toContain("am=12500.00");
});

it("says there is no UPI ID only when there is none", async () => {
  await open({ upiId: null });
  expect(screen.getByText(/has not added a UPI ID/)).toBeTruthy();
});

it("hides the call button when the garage has no phone number", async () => {
  await open({ phone: null });
  expect(screen.queryByRole("link", { name: /Call the garage/ })).toBeNull();
});

it.each([[0, "Billed today"], [1, "Oldest bill 1 day"], [41, "Oldest bill 41 days"]])("age of the oldest bill: %i -> %s", async (oldestDays, text) => {
  await open({}, { oldestDays });
  expect(screen.getByText(text)).toBeTruthy();
});
