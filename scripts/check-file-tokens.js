// Fails when a change makes a file too big for an agent to read and edit in one
// go. It is a ratchet: a file that was already over the limit at HEAD passes as
// long as it did not grow. Without that, a one-line fix in an old, large file
// forces a split of the whole file into the same change.
// Tokens are estimated as bytes / 4, which is close enough for code.
// Usage: node scripts/check-file-tokens.js [<file>...]
// With no files, it checks everything that differs from HEAD.

import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";

const MAX_TOKENS = 5000;
const BYTES_PER_TOKEN = 4;

// Generated files that nobody edits by hand, and workflow files, which
// GitHub reads as one file each and which cannot be split.
const IGNORED = [
  /(^|\/)package-lock\.json$/,
  /^drizzle\//,
  /^\.github\/workflows\/[^/]+\.yml$/,
];

const isBinary = (contents) => contents.subarray(0, 8000).includes(0);

const git = (...args) =>
  execFileSync("git", args, {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "ignore"],
  });

const changedFiles = () =>
  [
    git("diff", "-z", "--name-only", "--relative", "--diff-filter=d", "HEAD"),
    git("ls-files", "-z", "--others", "--exclude-standard"),
  ]
    .flatMap((output) => output.split("\0"))
    .filter((file) => file !== "" && existsSync(file));

// 0 for a file that is not in HEAD: a new file gets no allowance.
const bytesAtHead = (file) => {
  try {
    return Number(git("cat-file", "-s", `HEAD:./${file}`));
  } catch {
    return 0;
  }
};

const named = process.argv.slice(2);

const oversized = (named.length > 0 ? named : changedFiles())
  .map((file) => file.replaceAll("\\", "/").replace(`${process.cwd()}/`, ""))
  .filter((file) => !IGNORED.some((pattern) => pattern.test(file)))
  .map((file) => ({ file, contents: readFileSync(file) }))
  .filter(({ contents }) => !isBinary(contents))
  .map(({ file, contents }) => ({
    file,
    bytes: contents.length,
    tokens: Math.ceil(contents.length / BYTES_PER_TOKEN),
  }))
  .filter(({ tokens }) => tokens > MAX_TOKENS)
  .filter(({ file, bytes }) => bytes > bytesAtHead(file));

if (oversized.length > 0) {
  console.error(
    `These files are over ${MAX_TOKENS} tokens (bytes / 4), and this change grew them:\n`
  );
  for (const { file, tokens } of oversized) {
    console.error(`  ${file}: ~${tokens} tokens`);
  }
  console.error(`
Move code out of each file before you commit. Do not delete code or squash it
onto fewer lines. A file that was already over the limit only has to end up no
bigger than it was: move out the part you are working on, and leave the rest.

How to split:
- Find the seams. Look for groups of functions, components, or tests that
  change together and share little with the rest of the file.
- Route modules (app/routes/*): keep the loader, action, and page component in
  the route file. Move the business logic into a module in app/modules/ and
  sub-components into their own files in app/components/.
- Logic that is already in a module (app/modules/<name>/): split it into more
  files under lib/. Keep the entry points (index.ts, index.server.ts) small. Do
  not add a barrel file. See app/modules/README.md.
- Tests: split by the behaviour under test, one file per area (for example
  <name>.refunds.test.ts, <name>.permissions.test.ts). Move shared fixtures
  into a fixtures file in the same tests/ folder.
- Scripts and seed data: move large data literals into their own files and
  import them.

When you are done, run \`npm run check\` and commit again.`);
  process.exit(1);
}
