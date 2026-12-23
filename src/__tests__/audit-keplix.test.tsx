import { screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import type { ReactNode } from "react";
vi.mock("next/link", () => ({ default: ({ children, href }: { children: ReactNode; href: string }) => <a href={href}>{children}</a> }));
import { renderAs } from "@/test/renderAs";
import Audit from "@/app/app/audit/page";

it("a change made by KEPLIX staff reads as KEPLIX, with plan names and dates", async () => {
  const row = { entity: "Garage", entityId: "g1", target: "", actor: null, createdAt: "2026-12-22T06:00:00.000Z" };
  renderAs(<Audit />, ["audit.view"], { roleKey: "owner", data: [[/audit/, { total: 3, people: [], logs: [
    { ...row, id: "1", action: "platform.plan", before: { plan: "free" }, after: { plan: "starter" } },
    { ...row, id: "2", action: "platform.trial", before: { trialEndsAt: "2027-01-02T00:00:00.000Z" }, after: { trialEndsAt: "2027-01-09T00:00:00.000Z" } },
    { ...row, id: "3", action: "settings.data.edit", before: { active: true }, after: { active: false } },
  ] }]] });
  expect(await screen.findByText("KEPLIX changed your plan")).toBeInTheDocument();
  expect(screen.getByText("KEPLIX extended your trial")).toBeInTheDocument();
  expect(screen.getByText("No plan")).toBeInTheDocument();
  expect(screen.getByText("Workshop Starter")).toBeInTheDocument();
  expect(screen.getByText("9 Jan 2027")).toBeInTheDocument();
  expect(screen.getAllByText("KEPLIX")).toHaveLength(4); // who and role, on two rows
  expect(screen.getAllByText("System")).toHaveLength(2); // the ordinary row is unchanged
});
