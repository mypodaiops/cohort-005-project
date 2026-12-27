import { expect, it } from "vitest";
import { verdictTail } from "./verdict-tail";

it("gives only the count when every finding is inline", () => {
  expect(verdictTail(3, []).trim()).toBe("**Left as inline comments:** 3");
});

it("keeps a finding that is outside the diff in full", () => {
  const tail = verdictTail(0, [
    { path: "app/a.ts", line: 7, body: "Inject the clock." },
  ]);
  expect(tail).toContain("### `app/a.ts:7`\n\nInject the clock.");
});
