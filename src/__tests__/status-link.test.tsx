import { act, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { renderAs } from "@/test/renderAs";
import StatusPage from "@/app/s/[token]/page";

vi.mock("next/link", () => ({ default: ({ children, href }: { children: React.ReactNode; href: string }) => <a href={href}>{children}</a> }));

const steps = ["Received", "Estimate sent", "Approved", "In work", "Ready", "Delivered"].map((label, i) => ({ label, state: i ? "next" : "now", time: null }));
const open = async (status: string) => {
  const params = Promise.resolve({ token: "tok" });
  const data = { garage: { name: "Sharma Auto Works", city: "Gurugram", address: null, phone: "9810000000" }, job: { number: 7, status, promisedAt: "2026-12-23T11:00:00Z" }, vehicle: { plate: "HR26EB1092", make: "Hyundai", model: "Creta" }, customer: "Neha", mechanic: "Imran", steps };
  await act(async () => { renderAs(<StatusPage params={params} />, [], { data: [[/public\/status/, data]] }); });
};

it.each([
  ["received", "We have your Hyundai Creta"],
  ["inspecting", "We have your Hyundai Creta"],
  ["estimate_sent", "The estimate for your Hyundai Creta was sent to you"],
  ["approved", "Work on your Hyundai Creta starts soon"],
  ["in_progress", "Your Hyundai Creta is being worked on"],
  ["qc", "Your Hyundai Creta is being worked on"],
  ["ready", "Your Hyundai Creta is ready"],
  ["delivered", "Your Hyundai Creta was delivered"],
])("%s: heading says what is really happening", async (status, text) => {
  await open(status);
  expect((await screen.findByRole("heading", { level: 1 })).textContent).toBe(text);
  expect(screen.getByRole("region", { name: "Job steps" })).toBeTruthy();
});

it("a cancelled job shows no steps and no ready time", async () => {
  await open("cancelled");
  expect((await screen.findByRole("heading", { level: 1 })).textContent).toBe("The job on your Hyundai Creta was cancelled");
  expect(screen.queryByRole("region", { name: "Job steps" })).toBeNull();
  expect(screen.queryByText(/Expected ready/)).toBeNull();
});
