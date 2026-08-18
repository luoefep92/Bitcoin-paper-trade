import { getEnv } from "../../config/env.js";
import { withRetry } from "../../utils/retry.js";
import type { ImageAdapter, ImageGenerationRequest, ImageGenerationResult } from "./imageClient.js";

/** OpenAI Images API (e.g. gpt-image-1 / dall-e-3) adapter. */
export const openaiImageAdapter: ImageAdapter = {
  name: "openai-image",
  isMock: false,
  async generate(req: ImageGenerationRequest): Promise<ImageGenerationResult> {
    const env = getEnv();
    return withRetry(async () => {
      const res = await fetch("https://api.openai.com/v1/images/generations", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${env.OPENAI_IMAGE_API_KEY}`,
        },
        body: JSON.stringify({
          model: "gpt-image-1",
          prompt: req.prompt,
          size: "1024x1024",
        }),
      });
      if (!res.ok) throw new Error(`OpenAI Image API error ${res.status}: ${await res.text()}`);
      const json = (await res.json()) as { data: { url?: string; b64_json?: string }[] };
      const url = json.data[0]?.url;
      if (!url) throw new Error("OpenAI Image API returned no url (b64_json responses need local decoding — see TODO)");
      // TODO: if using b64_json response_format, decode and persist via utils/files.ts instead of returning a remote url.
      return { url, provider: "openai", isMock: false };
    });
  },
};
