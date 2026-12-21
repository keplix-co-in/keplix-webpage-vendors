import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { StockPicker } from "@/components/StockPicker";

const t = vi.hoisted(() => ({ modules: [] as string[], parts: vi.fn().mockResolvedValue([]) }));
vi.mock("@/hooks/useMe", () => ({ useMe: () => ({ data: { modules: t.modules } }) }));
vi.mock("@/lib/api", async (orig) => {
  const m = await orig<typeof import("@/lib/api")>();
  return { ...m, api: { ...m.api, parts: t.parts, catalogue: vi.fn().mockResolvedValue({ services: [] }) } };
});
const show = (service?: boolean) => render(<QueryClientProvider client={new QueryClient()}><StockPicker onPick={() => {}} onService={service ? () => {} : undefined} /></QueryClientProvider>);

describe("part search follows the plan", () => {
  it("shows no stock search without stock in the plan, so the name is just typed", () => {
    t.modules = ["work", "finance"];
    const { container } = show();
    expect(container).toBeEmptyDOMElement();
    expect(t.parts).not.toHaveBeenCalled();
  });
  it("keeps the service search without stock", () => {
    t.modules = ["work", "finance"];
    show(true);
    expect(screen.getByRole("searchbox", { name: "Search a service" })).toBeInTheDocument();
    expect(t.parts).not.toHaveBeenCalled();
  });
  it("searches stock when the plan has it", () => {
    t.modules = ["work", "finance", "stock"];
    show();
    expect(screen.getByRole("searchbox", { name: "Search stock" })).toBeInTheDocument();
  });
});
