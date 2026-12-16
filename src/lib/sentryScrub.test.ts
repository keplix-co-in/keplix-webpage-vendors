import { expect, it } from "vitest";
import { scrubEvent, scrubText } from "./sentryScrub";

it("blanks what identifies a customer before it goes to Sentry", () => {
  expect(scrubText("9876543210 HR28JJ5670 http://x/r/abcdef123456?q=Asha")).toBe("[phone] [plate] http://x/r/[hidden]?[hidden]");
  expect(scrubEvent({ user: { id: "1" }, request: { url: "/app", cookies: {} } })).toEqual({ request: { url: "/app" } });
});
