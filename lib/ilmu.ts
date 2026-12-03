// Member 3 (AI brain): calls ILMU. Server only: the API key must never reach the browser.
// Docs: https://docs.ilmu.ai/docs/getting-started/overview (OpenAI-compatible chat completions)

// ILMU_BASE_URL is only for testing against a fake server; leave it unset in real use.
const ILMU_URL = `${process.env.ILMU_BASE_URL?.trim() || "https://api.ilmu.ai/v1"}/chat/completions`;
const TIMEOUT_MS = 25_000;

export type ChatMessage = { role: "system" | "user" | "assistant"; content: string };

export class IlmuError extends Error {
  constructor(message: string, public status?: number) {
    super(message);
  }
}

export function hasIlmuKey(): boolean {
  return Boolean(process.env.ILMU_API_KEY?.trim());
}

/** Ask ILMU for a JSON answer. Throws IlmuError on no key, timeout, HTTP error or empty reply. */
export async function askIlmuJson(messages: ChatMessage[]): Promise<string> {
  const key = process.env.ILMU_API_KEY?.trim();
  if (!key) throw new IlmuError("ILMU_API_KEY is not set");

  const res = await fetch(ILMU_URL, {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: process.env.ILMU_MODEL?.trim() || "ilmu-mini-v3.3",
      messages,
      response_format: { type: "json_object" },
      reasoning_effort: "low", // faster answers; meal planning doesn't need deep reasoning
      temperature: 0.7,
      max_tokens: 8000, // 3 detailed recipes in Chinese or Malay can pass 4000
    }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
    cache: "no-store",
  }).catch((e: unknown) => {
    throw new IlmuError(e instanceof Error && e.name === "TimeoutError" ? "ILMU timed out" : "ILMU unreachable");
  });

  if (!res.ok) {
    // 401 bad key, 402/429 out of credit or rate limited, 5xx ILMU problem. Error format is OpenAI's.
    const body = await res.text().catch(() => "");
    throw new IlmuError(`ILMU HTTP ${res.status}: ${body.slice(0, 200)}`, res.status);
  }
  const data = (await res.json()) as { choices?: { message?: { content?: string | null }; finish_reason?: string }[] };
  const content = data.choices?.[0]?.message?.content;
  if (data.choices?.[0]?.finish_reason === "length") throw new IlmuError("ILMU's answer was cut off (too long)");
  if (!content || !content.trim()) throw new IlmuError("ILMU returned an empty answer");
  return content;
}
