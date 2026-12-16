import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { PartTaken } from "./PartTaken";

const api = vi.hoisted(() => ({ takePart: vi.fn().mockResolvedValue({}), returnPart: vi.fn().mockResolvedValue({}) }));
vi.mock("@/lib/steps", () => ({ steps: api }));
const line = { id: "l1", kind: "part" as const, name: "Oil", qty: 1, approved: true, partId: "p1" };
const show = (extra: object) => render(<QueryClientProvider client={new QueryClient()}><PartTaken jobId="j1" line={{ ...line, ...extra }} people={[{ id: "m2", name: "Vikas" }]} defaultPerson="m2" /></QueryClientProvider>);

describe("PartTaken", () => {
  it("takes the part in the job mechanic's name", async () => {
    show({});
    fireEvent.click(screen.getByRole("button", { name: "Part taken" }));
    await waitFor(() => expect(api.takePart).toHaveBeenCalledWith("j1", "l1", "m2"));
  });
  it("shows who took it and can return it", async () => {
    show({ takenAt: "2026-12-16T05:00:00Z", takenBy: "Vikas" });
    expect(screen.getByText("Taken by Vikas")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Returned" }));
    await waitFor(() => expect(api.returnPart).toHaveBeenCalledWith("j1", "l1"));
  });
});
