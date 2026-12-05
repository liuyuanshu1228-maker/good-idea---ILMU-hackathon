// npm run check:live [-- https://other-url] [-- --strict]  →  which tiers the live link really serves.
// Run it after Vercel deploys main (.github/workflows/live.yml does, by itself), then copy the result
// into the README Status table. --strict: exit 1 when a tier is not live (the workflow uses it).
// Free: it only opens pages and calls routes in ways that never reach ILMU or YouTube
// (scan with no photo, video with no dish). No key needed, nothing is printed but status codes.
const args = process.argv.slice(2);
const STRICT = args.includes("--strict");
const BASE = (args.find((a) => !a.startsWith("--")) || process.env.LIVE_URL || "https://good-idea-ilmu-hackathon.vercel.app").replace(/\/+$/, "");
const TIMEOUT_MS = 15000;

async function probe(path, init) {
  try {
    const res = await fetch(BASE + path, { redirect: "follow", signal: AbortSignal.timeout(TIMEOUT_MS), ...init });
    const type = res.headers.get("content-type") ?? "";
    const body = type.includes("json") ? await res.json().catch(() => null) : await res.text().catch(() => "");
    return { status: res.status, body };
  } catch (e) {
    return { status: 0, body: null, error: e?.name === "TimeoutError" ? "timeout" : "no answer" };
  }
}

const isJson = (b) => typeof b === "object" && b !== null;

// Each tier: what must answer for it to count as live. A route that does not exist answers 404 (or 405).
const TIERS = [
  {
    tier: "P0",
    what: "Meals, Pantry, Profile pages",
    run: async () => [await probe("/"), await probe("/pantry"), await probe("/profile")],
    live: (r) => r.every((x) => x.status === 200),
  },
  {
    tier: "P1",
    what: "POST /api/scan (no photo) and /account",
    run: async () => [
      await probe("/api/scan", { method: "POST", headers: { "content-type": "application/json" }, body: "{}" }),
      await probe("/account"),
    ],
    live: ([scan, account]) => scan.status === 200 && isJson(scan.body) && scan.body.error === "bad_image" && account.status === 200,
  },
  {
    tier: "P2",
    what: "/week page",
    run: async () => [await probe("/week")],
    live: ([week]) => week.status === 200,
  },
  {
    tier: "P3",
    what: "GET /api/video (no dish)",
    run: async () => [await probe("/api/video")],
    live: ([video]) => video.status === 200 && isJson(video.body) && video.body.videoId === null,
  },
  {
    tier: "P4",
    what: "/health page and POST /api/log-text (empty text, no AI call)",
    run: async () => [
      await probe("/health"),
      await probe("/api/log-text", { method: "POST", headers: { "content-type": "application/json" }, body: "{}" }),
    ],
    live: ([health, log]) => health.status === 200 && log.status === 200 && isJson(log.body) && log.body.error === "empty",
  },
];

const day = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kuala_Lumpur", day: "numeric", month: "short" }).format(new Date());
console.log(`Live check: ${BASE}  (${day}, MYT)\n`);

let reachable = false;
let notLive = 0;
for (const t of TIERS) {
  const results = await t.run();
  if (results.some((r) => r.status > 0)) reachable = true;
  const live = t.live(results);
  if (!live) notLive++;
  const codes = results.map((r) => r.error ?? r.status).join(", ");
  console.log(`${live ? "✅ live    " : "❌ not live"}  ${t.tier}  ${t.what}  [${codes}]`);
}

if (!reachable) {
  console.error(`\nCould not reach ${BASE}: check the URL or your network. Nothing above says anything about the app.`);
  process.exit(1);
}
console.log(`\nFor README Status: write "live (checked ${day})" on each ✅ tier, "not on the live link (checked ${day})" on each ❌ tier.`);
console.log("This checks that the pages and routes exist, not that ILMU answers well or that it works on a real phone.");
if (STRICT && notLive > 0) process.exit(1);
