import { getEnv } from "../../config/env.js";
import { withRetry } from "../../utils/retry.js";
import { childLogger } from "../../utils/logger.js";
import type { AiAdapter, AiCompletionRequest } from "./aiClient.js";

const log = childLogger("openaiAdapter");

/**
 * Thin REST client for OpenAI's Chat Completions API. Uses global fetch
 * (Node 20+) instead of the official SDK to keep the dependency surface
 * small — swap in the `openai` package here if you prefer it.
 */
export const openaiAdapter: AiAdapter = {
  name: "openai",
  isMock: false,
  async complete(req: AiCompletionRequest): Promise<string> {
    const env = getEnv();
    const model = req.model ?? env.AI_MODEL_TEXT;

    return withRetry(
      async () => {
        const res = await fetch("https://api.openai.com/v1/chat/completions", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${env.OPENAI_API_KEY}`,
          },
          body: JSON.stringify({
            model,
            temperature: req.temperature ?? 0.7,
            response_format: { type: "json_object" },
            messages: [
              { role: "system", content: req.system },
              { role: "user", content: req.prompt },
            ],
          }),
        });
        if (!res.ok) {
          const text = await res.text();
          throw new Error(`OpenAI API error ${res.status}: ${text}`);
        }
        const json = (await res.json()) as {
          choices: { message: { content: string } }[];
        };
        const content = json.choices[0]?.message?.content;
        if (!content) throw new Error("OpenAI response contained no content");
        return content;
      },
      { retries: 3, onRetry: (attempt, err) => log.warn({ attempt, err }, "Retrying OpenAI call") }
    );
  },
};
