// Member 3 (AI brain): calls ILMU. Server only: the API key must never reach the browser.
// Docs: https://docs.ilmu.ai/docs/getting-started/overview (OpenAI-compatible chat completions)

// ILMU_BASE_URL is only for testing against a fake server; leave it unset in real use.
const ILMU_BASE = () => process.env.ILMU_BASE_URL?.trim() || "https://api.ilmu.ai/v1";
const TIMEOUT_MS = 25_000;

/** Text, or (P1, photo scan) a list of parts in the OpenAI format: text + image_url. */
export type ContentPart = { type: "text"; text: string } | { type: "image_url"; image_url: { url: string; detail?: "low" | "high" | "auto" } };
export type ChatMessage = { role: "system" | "user" | "assistant"; content: string | ContentPart[] };

export class IlmuError extends Error {
  constructor(message: string, public status?: number) {
    super(message);
  }
}

export function hasIlmuKey(): boolean {
  return Boolean(process.env.ILMU_API_KEY?.trim());
}

/**
 * Where the photo scan goes. By default: ILMU, same key, same model.
 * If ILMU turns out not to read images, set SCAN_BASE_URL + SCAN_API_KEY + SCAN_MODEL in .env.local / Vercel
 * to any OpenAI-compatible vision model, and nothing else in the app has to change.
 */
export function scanTarget(): { baseUrl: string; key: string | undefined; model: string } {
  const key = process.env.SCAN_API_KEY?.trim() || process.env.ILMU_API_KEY?.trim();
  return {
    baseUrl: process.env.SCAN_BASE_URL?.trim() || ILMU_BASE(),
    key,
    model: process.env.SCAN_MODEL?.trim() || process.env.ILMU_MODEL?.trim() || "ilmu-mini-v3.3",
  };
}

export function hasScanKey(): boolean {
  return Boolean(scanTarget().key);
}

type Options = { baseUrl?: string; key?: string; model?: string; timeoutMs?: number; maxTokens?: number; temperature?: number };

/** Ask ILMU for a JSON answer. Throws IlmuError on no key, timeout, HTTP error or empty reply. */
export async function askIlmuJson(messages: ChatMessage[], opts: Options = {}): Promise<string> {
  const key = opts.key ?? process.env.ILMU_API_KEY?.trim();
  if (!key) throw new IlmuError("ILMU_API_KEY is not set");

  const res = await fetch(`${opts.baseUrl ?? ILMU_BASE()}/chat/completions`, {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: opts.model ?? (process.env.ILMU_MODEL?.trim() || "ilmu-mini-v3.3"),
      messages,
      response_format: { type: "json_object" },
      reasoning_effort: "low", // faster answers; meal planning doesn't need deep reasoning
      temperature: opts.temperature ?? 0.7,
      max_tokens: opts.maxTokens ?? 8000, // 3 detailed recipes in Chinese or Malay can pass 4000
    }),
    signal: AbortSignal.timeout(opts.timeoutMs ?? TIMEOUT_MS),
    cache: "no-store",
  }).catch((e: unknown) => {
    throw new IlmuError(e instanceof Error && e.name === "TimeoutError" ? "ILMU timed out" : "ILMU unreachable");
  });

  if (!res.ok) {
    // 400 often = this model can't take images, 401 bad key, 402/429 out of credit or rate limited, 5xx ILMU problem.
    const body = await res.text().catch(() => "");
    throw new IlmuError(`ILMU HTTP ${res.status}: ${body.slice(0, 200)}`, res.status);
  }
  const data = (await res.json()) as { choices?: { message?: { content?: string | null }; finish_reason?: string }[] };
  const content = data.choices?.[0]?.message?.content;
  if (data.choices?.[0]?.finish_reason === "length") throw new IlmuError("ILMU's answer was cut off (too long)");
  if (!content || !content.trim()) throw new IlmuError("ILMU returned an empty answer");
  return content;
}
