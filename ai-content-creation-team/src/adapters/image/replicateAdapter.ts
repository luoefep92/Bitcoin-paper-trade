import { getEnv } from "../../config/env.js";
import { withRetry } from "../../utils/retry.js";
import type { ImageAdapter, ImageGenerationRequest, ImageGenerationResult } from "./imageClient.js";

/**
 * Replicate adapter. TODO: replace MODEL_VERSION with the exact model
 * version hash you want to pin (e.g. an SDXL or FLUX checkpoint) — Replicate
 * requires a specific version id per prediction.
 */
const MODEL_VERSION = "REPLACE_WITH_REPLICATE_MODEL_VERSION_ID";

export const replicateAdapter: ImageAdapter = {
  name: "replicate",
  isMock: false,
  async generate(req: ImageGenerationRequest): Promise<ImageGenerationResult> {
    const env = getEnv();
    return withRetry(async () => {
      const createRes = await fetch("https://api.replicate.com/v1/predictions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Token ${env.REPLICATE_API_TOKEN}`,
        },
        body: JSON.stringify({
          version: MODEL_VERSION,
          input: { prompt: req.prompt, aspect_ratio: req.aspectRatio },
        }),
      });
      if (!createRes.ok) throw new Error(`Replicate API error ${createRes.status}: ${await createRes.text()}`);
      const prediction = (await createRes.json()) as { urls: { get: string } };

      // Poll until the prediction completes. TODO: consider webhooks for production instead of polling.
      let status = "starting";
      let output: string[] | undefined;
      for (let i = 0; i < 30 && status !== "succeeded" && status !== "failed"; i++) {
        await new Promise((resolve) => setTimeout(resolve, 2000));
        const pollRes = await fetch(prediction.urls.get, {
          headers: { Authorization: `Token ${env.REPLICATE_API_TOKEN}` },
        });
        const polled = (await pollRes.json()) as { status: string; output?: string[] };
        status = polled.status;
        output = polled.output;
      }
      if (status !== "succeeded" || !output?.[0]) {
        throw new Error(`Replicate prediction did not succeed (status=${status})`);
      }
      return { url: output[0], provider: "replicate", isMock: false };
    });
  },
};
