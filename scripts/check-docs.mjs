// Checks that every file or folder AGENTS.md names in backticks still exists,
// so a rename never leaves a rule pointing at nothing. Part of `npm run check`.
// Skips placeholders and globs (`YYYY-MM-DD`, `p0-…`, `lib/*.test.mjs`), git refs
// (`origin/main`) and `.env.local`, which is never committed.
import { existsSync, readFileSync } from "node:fs";

const FILE = "AGENTS.md";
const EXT = /\.(ts|tsx|mjs|js|md|json|css)$/;
const SKIP = /[*…]|YYYY|^origin\//;

const text = readFileSync(FILE, "utf8");
const paths = new Set();
for (const [, ref] of text.matchAll(/`([^`\s]+)`/g)) {
  if (!/^[\w.\-/*…]+$/.test(ref) || SKIP.test(ref) || ref === ".env.local") continue;
  if (ref.includes("/") || EXT.test(ref) || ref.startsWith(".env")) paths.add(ref);
}

const missing = [...paths].filter((p) => !existsSync(p));
if (missing.length) {
  console.error(`${FILE} points to paths that do not exist:\n` + missing.map((p) => `  ${p}`).join("\n"));
  process.exit(1);
}
console.log(`${FILE}: ${paths.size} paths, all present`);
