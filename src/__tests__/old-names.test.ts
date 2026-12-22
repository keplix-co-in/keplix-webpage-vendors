import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, it } from "vitest";

const files = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((d) => (d.isDirectory() ? (d.name === "__tests__" ? [] : files(join(dir, d.name))) : /\.tsx?$/.test(d.name) && !/\.test\./.test(d.name) ? [join(dir, d.name)] : []));

// The product is KEPLIX. The old working name and its web address must not come back on any screen.
it("no screen shows the old product name or address", () => {
  expect(files("src").filter((f) => /garageos\.|garage os\b|\[SAMPLE\]/i.test(readFileSync(f, "utf8")))).toEqual([]);
});

it("the reverse payment button is tall enough for a thumb (44px)", () => {
  const src = readFileSync("src/app/app/bills/[id]/page.tsx", "utf8");
  expect(src).toMatch(/className="[^"]*min-h-11[^"]*" onClick=\{\(\) => \{ setReverseId\(p\.id\)/);
});
