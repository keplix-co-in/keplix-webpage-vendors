import { readdirSync, readFileSync, statSync, existsSync } from "node:fs";
import { join } from "node:path";
import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import nextConfig from "../../next.config";
import { HI } from "@/lib/hi";
import { JobPhoto } from "@/components/work/JobPhoto";
import BillsPage from "@/app/app/bills/page";
import { renderAs } from "@/test/renderAs";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn() }),
  usePathname: () => "/app/bills", useSearchParams: () => new URLSearchParams(), useParams: () => ({}),
}));
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

const files = (dir: string): string[] => readdirSync(dir).flatMap((f) => {
  const p = join(dir, f);
  return statSync(p).isDirectory() ? files(p) : /\.tsx?$/.test(f) ? [p] : [];
});

describe("Hindi", () => {
  it("has a Hindi line for every sentence the app passes to tr() or tk()", () => {
    const missing = new Set<string>();
    for (const f of files("src")) {
      const path = f.replace(/\\/g, "/");
      if (/__tests__|\/test\/|\/lib\/hi|\/app\/dev\//.test(path)) continue;
      for (const m of readFileSync(f, "utf8").matchAll(/\b(?:tr|tk)\(\s*("(?:[^"\\\n]|\\.)*")/g)) {
        const key = JSON.parse(m[1]!) as string;
        if (/^Hi \{a\}, your bill|^Namaste|^@(media|page)/.test(key)) continue; // customer messages stay English on purpose; print CSS is not text
        if (!(key in HI)) missing.add(`${path}: ${key}`);
      }
    }
    expect([...missing]).toEqual([]);
  });
});

describe("Bill search", () => {
  it("asks the server, so bills that are not on the screen yet are found too", async () => {
    const { calls } = renderAs(<BillsPage />, ["bills.view", "finance.view", "bills.create"], {});
    fireEvent.change(await screen.findByLabelText("Search"), { target: { value: "  MH12AB  " } });
    await waitFor(() => expect(calls.filter((c) => /^\/bills.*[?&]q=MH12AB(&|$)/.test(c)).length).toBeGreaterThan(0));
  });
});

describe("Job photo", () => {
  it("says a deleted photo expired instead of showing a broken picture", () => {
    renderAs(<JobPhoto src="expired" alt="Front" className="h-20" />, []);
    expect(screen.getByText("Photo expired")).toBeTruthy();
    expect(document.querySelector("img")).toBeNull();
  });
});

describe("Page security", () => {
  it("limits where scripts come from and where data can go, on every page", async () => {
    const rules = await nextConfig.headers!();
    const csp = rules.flatMap((r) => r.headers).find((h) => h.key === "Content-Security-Policy")!.value;
    const part = (n: string) => csp.split("; ").find((d) => d.startsWith(`${n} `)) ?? "";
    expect(part("default-src")).toBe("default-src 'self'");
    expect(part("script-src")).not.toMatch(/https?:|\*|unsafe-eval/);
    expect(part("connect-src")).not.toMatch(/\*|https:(\s|$)/);
    expect(part("img-src")).toContain("https://*.backblazeb2.com");
    expect(part("frame-ancestors")).toContain("'none'");
  });
});

it("has a browser tab icon", () => expect(existsSync("src/app/icon.svg")).toBe(true));
