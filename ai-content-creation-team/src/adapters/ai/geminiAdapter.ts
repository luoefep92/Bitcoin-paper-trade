import { getEnv } from "../../config/env.js";
import { withRetry } from "../../utils/retry.js";
import { childLogger } from "../../utils/logger.js";
import type { AiAdapter, AiCompletionRequest } from "./aiClient.js";

const log = childLogger("geminiAdapter");

/** Thin REST client for the Google Gemini generateContent API. */
export const geminiAdapter: AiAdapter = {
  name: "gemini",
  isMock: false,
  async complete(req: AiCompletionRequest): Promise<string> {
    const env = getEnv();
    const model = req.model ?? env.AI_MODEL_TEXT;
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${env.GEMINI_API_KEY}`;

    return withRetry(
      async () => {
        const res = await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: req.system }] },
            contents: [{ role: "user", parts: [{ text: req.prompt }] }],
            generationConfig: {
              temperature: req.temperature ?? 0.7,
              responseMimeType: "application/json",
            },
          }),
        });
        if (!res.ok) {
          const text = await res.text();
          throw new Error(`Gemini API error ${res.status}: ${text}`);
        }
        const json = (await res.json()) as {
          candidates: { content: { parts: { text?: string }[] } }[];
        };
        const text = json.candidates[0]?.content?.parts?.map((p) => p.text ?? "").join("");
        if (!text) throw new Error("Gemini response contained no text content");
        return text;
      },
      { retries: 3, onRetry: (attempt, err) => log.warn({ attempt, err }, "Retrying Gemini call") }
    );
  },
};
