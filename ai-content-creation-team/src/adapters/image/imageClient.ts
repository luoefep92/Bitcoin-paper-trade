import { getEnv } from "../../config/env.js";
import { childLogger } from "../../utils/logger.js";
import { mockImageAdapter } from "./mockImageAdapter.js";
import { openaiImageAdapter } from "./openaiImageAdapter.js";
import { replicateAdapter } from "./replicateAdapter.js";
import { stabilityAdapter } from "./stabilityAdapter.js";

const log = childLogger("imageClient");

export interface ImageGenerationRequest {
  prompt: string;
  aspectRatio: string;
  /** Used to build deterministic file names for local mock placeholders. */
  id: string;
}

export interface ImageGenerationResult {
  url: string;
  localPath?: string;
  provider: string;
  isMock: boolean;
}

export interface ImageAdapter {
  name: string;
  isMock: boolean;
  generate(req: ImageGenerationRequest): Promise<ImageGenerationResult>;
}

export function getImageAdapter(): ImageAdapter {
  const env = getEnv();

  if (env.MOCK_MODE) {
    log.debug("MOCK_MODE enabled — using mock image adapter");
    return mockImageAdapter;
  }

  switch (env.IMAGE_PROVIDER) {
    case "openai":
      if (env.OPENAI_IMAGE_API_KEY) return openaiImageAdapter;
      break;
    case "replicate":
      if (env.REPLICATE_API_TOKEN) return replicateAdapter;
      break;
    case "stability":
      if (env.STABILITY_API_KEY) return stabilityAdapter;
      break;
  }
  log.warn(`IMAGE_PROVIDER=${env.IMAGE_PROVIDER} missing credentials — falling back to mock`);
  return mockImageAdapter;
}
