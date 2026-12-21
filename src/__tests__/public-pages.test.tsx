import { render, screen, fireEvent } from "@testing-library/react";
import { vi } from "vitest";
import type { ReactNode } from "react";

vi.mock("next/link", () => ({ default: ({ children, href }: { children: ReactNode; href: string }) => <a href={href}>{children}</a> }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), replace: vi.fn() }) }));
import { StaffLoginForm } from "@/components/auth/StaffLoginForm";

it("staff login has a keypad and a Log in button, and accepts typing", () => {
  render(<StaffLoginForm />);
  expect(screen.getByText("Forgot PIN? Ask the owner or a manager.")).toBeTruthy();
  fireEvent.change(screen.getByLabelText("Mobile number"), { target: { value: "9876543210" } });
  fireEvent.change(screen.getByLabelText("6-digit PIN"), { target: { value: "12a3" } });
  expect(screen.getByLabelText("6-digit PIN")).toHaveProperty("value", "123");
  fireEvent.click(screen.getByRole("button", { name: "4" }));
  expect(screen.getByLabelText("6-digit PIN")).toHaveProperty("value", "1234");
  fireEvent.click(screen.getAllByRole("button", { name: "Log in" })[0]!);
  expect(screen.getByRole("alert").textContent).toBe("Enter your 6-digit PIN.");
});

import { Landing } from "@/components/Landing";
it("landing (Welcome board) has Sign in and Sign up buttons and three slides", () => {
  window.matchMedia ??= (() => ({ matches: true })) as unknown as typeof window.matchMedia;
  render(<Landing />);
  expect(screen.getByRole("link", { name: "Sign in" }).getAttribute("href")).toBe("/login");
  expect(screen.getByRole("link", { name: "Sign up" }).getAttribute("href")).toBe("/signup");
  expect(screen.getAllByRole("button", { name: /^Slide \d/ })).toHaveLength(3);
  expect(screen.getByRole("heading", { name: "Every job in one place" })).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: /Slide 2/ }));
  expect(screen.getByRole("heading", { name: "GST bills and UPI" })).toBeTruthy();
});
