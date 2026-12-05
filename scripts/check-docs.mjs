// Part of `npm run check`. Two checks:
// 1. Every file or folder AGENTS.md names in backticks still exists, so a rename never leaves a rule
//    pointing at nothing. Skips placeholders and globs (`YYYY-MM-DD`, `p0-…`, `lib/*.test.mjs`),
//    git refs (`origin/main`) and `.env.local`, which is never committed.
// 2. A branch that changes code (app/, components/, lib/, scripts/) against origin/main also changes a
//    note in docs/progress/ (AGENTS.md: "add done, open and next to today's note"). An untouched
//    README.md only gets a reminder: README Status changes when a tier's state changes, not on every fix.
//    Skipped when git or origin/main is missing (a fresh clone, Vercel's build); on main it finds nothing.
import { execSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";

// ---------- 1. AGENTS.md paths exist ----------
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

// ---------- 2. code changes come with a progress note ----------
const CODE = /^(app|components|lib|scripts)\//;
const NOTE = /^docs\/progress\/\d{4}-\d{2}-\d{2}\.md$/;
const lines = (s) => s.split(/\r?\n/).filter(Boolean);
const git = (cmd) => execSync(`git ${cmd}`, { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });

let changed = null;
try {
  git("rev-parse --verify --quiet origin/main");
  const committed = lines(git("diff --name-only origin/main...HEAD"));
  // porcelain: "XY path" or "R  old -> new"
  const working = lines(git("status --porcelain --untracked-files=all")).map((l) => l.slice(3).split(" -> ").pop());
  changed = [...new Set([...committed, ...working].map((p) => p.replace(/^"|"$/g, "")))];
} catch {
  console.log("progress: skipped (no git or no origin/main here)");
}

if (changed) {
  const code = changed.filter((p) => CODE.test(p));
  const notes = changed.filter((p) => NOTE.test(p));
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kuala_Lumpur" }).format(new Date());
  if (code.length === 0) {
    console.log("progress: no code changed against origin/main");
  } else if (notes.length === 0) {
    console.error(
      `progress: this branch changes ${code.length} code file(s) against origin/main (e.g. ${code[0]}) but no note in docs/progress/.\n` +
        `  Add done, open and next to docs/progress/${today}.md (docs/agents/docs-sync.md), then run the check again.`,
    );
    process.exit(1);
  } else {
    const todays = notes.includes(`docs/progress/${today}.md`);
    console.log(`progress: ${notes.join(", ")} changed${todays ? "" : ` (none for today, ${today} MYT: add one if you worked today)`}`);
    if (!changed.includes("README.md")) {
      console.log("progress: reminder: README.md unchanged. If a tier started, finished or went live, update its README Status row.");
    }
  }
}
