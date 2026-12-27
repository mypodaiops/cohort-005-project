import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

// Both scripts read git, so each test runs them in a repository of its own.

const script = (name: string): string =>
  fileURLToPath(new URL(name, import.meta.url));
const tsx = import.meta.resolve("tsx");

let repo: string;

const git = (...args: string[]): string =>
  execFileSync(
    "git",
    [
      ...["-c", "user.name=test", "-c", "user.email=test@example.com"],
      ...["-c", "commit.gpgsign=false", "-c", "core.hooksPath=/dev/null"],
      ...args,
    ],
    { cwd: repo, encoding: "utf8" }
  ).trim();

const write = (file: string, tokens: number): void =>
  writeFileSync(join(repo, file), "x".repeat(tokens * 4));

const commit = (): string => {
  git("add", "-A");
  git("commit", "-q", "-m", "commit");
  return git("rev-parse", "HEAD");
};

const run = (args: string[], env: Record<string, string> = {}) => {
  const { status, stdout, stderr } = spawnSync(process.execPath, args, {
    cwd: repo,
    encoding: "utf8",
    env: { ...process.env, ...env },
  });
  return { status, output: stdout + stderr };
};

beforeEach(() => {
  repo = mkdtempSync(join(tmpdir(), "diff-checks-"));
  git("init", "-q", "-b", "main");
  write("old-large.ts", 6000);
  write("small.ts", 10);
  commit();
});

afterEach(() => rmSync(repo, { recursive: true, force: true }));

describe("check-file-tokens", () => {
  const check = (...files: string[]) =>
    run([script("check-file-tokens.js"), ...files]);

  it("passes a file that was already over the limit and shrank", () => {
    write("old-large.ts", 5900);
    expect(check("old-large.ts").status).toBe(0);
  });

  it("fails a file that was already over the limit and grew", () => {
    write("old-large.ts", 6001);
    expect(check("old-large.ts").status).toBe(1);
  });

  it("fails a file that crosses the limit", () => {
    write("small.ts", 5001);
    expect(check("small.ts").status).toBe(1);
  });

  it("accepts the absolute paths lint-staged passes", () => {
    write("old-large.ts", 5900);
    write("small.ts", 5001);
    const { output } = check(
      git("rev-parse", "--show-toplevel") + "/old-large.ts",
      git("rev-parse", "--show-toplevel") + "/small.ts"
    );
    expect(output).toContain("small.ts: ~5001 tokens");
    expect(output).not.toContain("old-large.ts");
  });

  it("checks changed and untracked files when none are named", () => {
    expect(check().status).toBe(0);
    write("small.ts", 5001);
    write("new.ts", 5001);
    const { output } = check();
    expect(output).toContain("small.ts");
    expect(output).toContain("new.ts");
    expect(output).not.toContain("old-large.ts");
  });
});

describe("mutate-diff", () => {
  it("diffs against MUTATION_BASE, not the start of the branch", () => {
    const base = git("rev-parse", "HEAD");
    write("small.ts", 20);
    const head = commit();
    git("checkout", "-q", "-B", "review");
    const mutate = (env: Record<string, string>) =>
      run(["--import", tsx, script("mutate-diff.ts")], env);

    expect(mutate({ MUTATION_BASE: "" }).output).toContain(head.slice(0, 7));
    expect(mutate({ MUTATION_BASE: base }).output).toContain(base.slice(0, 7));
    expect(mutate({ MUTATION_BASE: "no-such-ref" }).status).not.toBe(0);
  });
});
