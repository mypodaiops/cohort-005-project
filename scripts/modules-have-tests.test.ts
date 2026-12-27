import { existsSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { expect, it } from "vitest";

// app/modules/README.md, rule 5. dependency-cruiser checks imports that exist,
// so it cannot report a tests/ folder that does not.

const modulesDir = fileURLToPath(new URL("../app/modules", import.meta.url));

const hasTests = (module: string): boolean => {
  const testsDir = `${modulesDir}/${module}/tests`;
  return (
    existsSync(testsDir) &&
    readdirSync(testsDir, { recursive: true, encoding: "utf8" }).some((file) =>
      /\.test\.tsx?$/.test(file)
    )
  );
};

it("every module in app/modules/ has a test file", () => {
  const untested = readdirSync(modulesDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && !hasTests(entry.name))
    .map((entry) => entry.name);
  expect(untested).toEqual([]);
});
