import { getEnv } from "../../config/env.js";
import { childLogger } from "../../utils/logger.js";
import { mockAiAdapter } from "./mockAiAdapter.js";
import { openaiAdapter } from "./openaiAdapter.js";
import { anthropicAdapter } from "./anthropicAdapter.js";
import { geminiAdapter } from "./geminiAdapter.js";

const log = childLogger("aiClient");

export type ResponseHint =
  | "trend_brief"
  | "hook_set"
  | "platform_draft"
  | "design_brief"
  | "content_score"
  | "learning_insights"
  | "generic";

export interface AiCompletionRequest {
  /** High-level system role describing the agent (e.g. "You are the Researcher agent"). */
  system: string;
  /** The concrete task prompt, expected to instruct "respond with valid JSON only". */
  prompt: string;
  /** Optional override model id. */
  model?: string;
  temperature?: number;
  /** Tells the mock adapter which deterministic JSON shape to synthesize. Ignored by real adapters. */
  responseHint?: ResponseHint;
  /** Structured context the mock adapter uses to make its fabricated output relevant. */
  context?: Record<string, unknown>;
}

export interface AiAdapter {
  name: string;
  isMock: boolean;
  complete(req: AiCompletionRequest): Promise<string>;
}

/**
 * Returns the configured AI adapter (OpenAI/Anthropic/Gemini) or falls back
 * to the deterministic mock adapter when MOCK_MODE is on or credentials are
 * missing. This is the single entry point every agent should import.
 */
export function getAiAdapter(): AiAdapter {
  const env = getEnv();

  if (env.MOCK_MODE) {
    log.debug("MOCK_MODE enabled — using mock AI adapter");
    return mockAiAdapter;
  }

  switch (env.AI_PROVIDER) {
    case "openai":
      if (env.OPENAI_API_KEY) return openaiAdapter;
      log.warn("AI_PROVIDER=openai but OPENAI_API_KEY missing — falling back to mock");
      return mockAiAdapter;
    case "anthropic":
      if (env.ANTHROPIC_API_KEY) return anthropicAdapter;
      log.warn("AI_PROVIDER=anthropic but ANTHROPIC_API_KEY missing — falling back to mock");
      return mockAiAdapter;
    case "gemini":
      if (env.GEMINI_API_KEY) return geminiAdapter;
      log.warn("AI_PROVIDER=gemini but GEMINI_API_KEY missing — falling back to mock");
      return mockAiAdapter;
    default:
      return mockAiAdapter;
  }
}
