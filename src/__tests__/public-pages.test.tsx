import { render, screen, fireEvent } from "@testing-library/react";
import { vi } from "vitest";
import type { ReactNode } from "react";

vi.mock("next/link", () => ({ default: ({ children, href }: { children: ReactNode; href: string }) => <a href={href}>{children}</a> }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), replace: vi.fn() }) }));
import { StaffLoginForm } from "@/components/auth/StaffLoginForm";

it("staff login tells staff to ask the owner for a forgotten PIN and fills dots from the keypad", () => {
  render(<StaffLoginForm />);
  expect(screen.getByText("Forgot PIN? Ask the owner.")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "1" }));
  expect(screen.getByRole("img", { name: /1 of 6/ })).toBeTruthy();
});

import { Landing } from "@/components/Landing";
it("landing has Sign in and Sign up buttons and three slides", () => {
  window.matchMedia ??= (() => ({ matches: true })) as unknown as typeof window.matchMedia;
  render(<Landing />);
  expect(screen.getByRole("link", { name: "Sign in" }).getAttribute("href")).toBe("/login");
  expect(screen.getByRole("link", { name: "Sign up" }).getAttribute("href")).toBe("/signup");
  expect(screen.getAllByRole("listitem")).toHaveLength(3);
});
