import { getEnv } from "../../config/env.js";
import { withRetry } from "../../utils/retry.js";
import { childLogger } from "../../utils/logger.js";
import type { AiAdapter, AiCompletionRequest } from "./aiClient.js";

const log = childLogger("anthropicAdapter");

/** Thin REST client for the Anthropic Messages API. */
export const anthropicAdapter: AiAdapter = {
  name: "anthropic",
  isMock: false,
  async complete(req: AiCompletionRequest): Promise<string> {
    const env = getEnv();
    const model = req.model ?? env.AI_MODEL_TEXT;

    return withRetry(
      async () => {
        const res = await fetch("https://api.anthropic.com/v1/messages", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-api-key": env.ANTHROPIC_API_KEY ?? "",
            "anthropic-version": "2023-06-01",
          },
          body: JSON.stringify({
            model,
            max_tokens: 4096,
            temperature: req.temperature ?? 0.7,
            system: `${req.system}\n\nRespond with valid JSON only, no prose, no markdown fences.`,
            messages: [{ role: "user", content: req.prompt }],
          }),
        });
        if (!res.ok) {
          const text = await res.text();
          throw new Error(`Anthropic API error ${res.status}: ${text}`);
        }
        const json = (await res.json()) as { content: { type: string; text?: string }[] };
        const textBlock = json.content.find((b) => b.type === "text");
        if (!textBlock?.text) throw new Error("Anthropic response contained no text content");
        return textBlock.text;
      },
      { retries: 3, onRetry: (attempt, err) => log.warn({ attempt, err }, "Retrying Anthropic call") }
    );
  },
};
