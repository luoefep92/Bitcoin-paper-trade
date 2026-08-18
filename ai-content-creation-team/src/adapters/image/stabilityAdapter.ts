import { getEnv } from "../../config/env.js";
import { withRetry } from "../../utils/retry.js";
import { writeTextFile } from "../../utils/files.js";
import { OUTPUT_DIRS } from "../../config/constants.js";
import { join } from "node:path";
import type { ImageAdapter, ImageGenerationRequest, ImageGenerationResult } from "./imageClient.js";

/** Stability AI (Stable Diffusion) REST adapter. */
export const stabilityAdapter: ImageAdapter = {
  name: "stability",
  isMock: false,
  async generate(req: ImageGenerationRequest): Promise<ImageGenerationResult> {
    const env = getEnv();
    return withRetry(async () => {
      const res = await fetch("https://api.stability.ai/v2beta/stable-image/generate/core", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${env.STABILITY_API_KEY}`,
          Accept: "application/json",
        },
        body: (() => {
          const form = new FormData();
          form.set("prompt", req.prompt);
          form.set("aspect_ratio", req.aspectRatio === "n/a" ? "1:1" : req.aspectRatio);
          form.set("output_format", "png");
          return form;
        })(),
      });
      if (!res.ok) throw new Error(`Stability API error ${res.status}: ${await res.text()}`);
      const json = (await res.json()) as { image: string }; // base64
      const localPath = join(OUTPUT_DIRS.assets, `${req.id}.png`);
      await writeTextFile(localPath, Buffer.from(json.image, "base64").toString("binary"));
      return { url: `file://${localPath}`, localPath, provider: "stability", isMock: false };
    });
  },
};
