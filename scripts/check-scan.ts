// P1: does the photo scan work? One real call with a photo.
// Run:  npm run check:scan                       (uses scripts/test-fridge.jpg, a drawn test picture)
//       npm run check:scan -- my-fridge.jpg      (your own photo: much better test)
// Reads ILMU_API_KEY (or SCAN_*) from .env.local. Never prints the key.
import { readFileSync } from "node:fs";
import { extname, resolve } from "node:path";
import { todayISO } from "../lib/expiry";
import { askIlmuJson, hasScanKey, IlmuError, scanTarget } from "../lib/ilmu";
import { extractJson } from "../lib/parsePlan";
import { buildScanMessages, checkImage, parseScan } from "../lib/scan";

const file = process.argv[2] ?? resolve(import.meta.dirname, "test-fridge.jpg");
const ext = extname(file).toLowerCase();
const mime = ext === ".png" ? "image/png" : ext === ".webp" ? "image/webp" : "image/jpeg";

async function main() {
  if (!hasScanKey()) {
    console.error("❌ No ILMU_API_KEY. Put ILMU_API_KEY=sk-... in .env.local (copy .env.example), then run again.");
    process.exit(1);
  }
  const image = `data:${mime};base64,${readFileSync(file).toString("base64")}`;
  const ok = checkImage(image);
  if (ok !== "ok") {
    console.error(`❌ ${file}: ${ok === "too_big" ? "photo too big (the app shrinks photos first; resize it below 3 MB for this test)" : "not a JPG/PNG/WEBP"}`);
    process.exit(1);
  }
  const { baseUrl, model } = scanTarget();
  console.log(`📸 Sending ${file} (${Math.round(image.length / 1024)} KB) to ${model} at ${baseUrl} …`);
  const t0 = Date.now();
  try {
    const reply = await askIlmuJson(buildScanMessages(image, "en", todayISO()), { ...scanTarget(), timeoutMs: 45_000, maxTokens: 3000, temperature: 0.2 });
    const secs = ((Date.now() - t0) / 1000).toFixed(1);
    const items = parseScan(extractJson(reply));
    if (items.length === 0) {
      console.log(`\n⚠️ The model answered in ${secs}s but found no food. Raw reply:\n${reply.slice(0, 500)}`);
      console.log("   It accepted the image, so images work. Try a real fridge photo: npm run check:scan -- photo.jpg");
      return;
    }
    console.log(`\n✅ IMAGES WORK. Answered in ${secs}s, found ${items.length} items:`);
    for (const i of items) console.log(`   ${i.name.padEnd(18)} ${(i.qty || "-").padEnd(10)} expires ${i.expiresOn ?? "?"}${i.guessed ? " (estimate)" : " (read from label)"}`);
  } catch (e) {
    const secs = ((Date.now() - t0) / 1000).toFixed(1);
    if (e instanceof IlmuError) {
      console.error(`\n❌ ${e.message} (after ${secs}s)`);
      if (e.status === 400 || e.status === 422)
        console.error(
          "   Most likely this model doesn't accept images. Ask ILMU which model does, and set SCAN_MODEL in .env.local,\n" +
            "   or point SCAN_BASE_URL / SCAN_API_KEY / SCAN_MODEL at another OpenAI-compatible vision model.",
        );
      if (e.status === 401) console.error("   The key is wrong or was revoked.");
      if (e.status === 402 || e.status === 429) console.error("   Out of credit or rate limited.");
    } else {
      console.error(`\n❌ The model answered, but not in the JSON shape we need: ${e instanceof Error ? e.message : e}`);
    }
    process.exitCode = 1;
  }
}
main();
