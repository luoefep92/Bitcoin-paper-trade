import type { AiCompletionRequest } from "../adapters/ai/aiClient.js";
import { PUBLISHABLE_STATUS } from "../types/approval.js";

/**
 * The Publisher agent doesn't call an AI model to publish (that would be
 * unsafe and non-deterministic) — it calls platform adapters directly. This
 * prompt exists only for optional AI-assisted error triage / retry
 * suggestions when a publish attempt fails.
 */
export function buildPublisherTriagePrompt(errorMessage: string, platform: string): AiCompletionRequest {
  const system =
    "You are the Publisher agent on a 7-person AI content creation team. " +
    `Hard rule: if approval status is not exactly "${PUBLISHABLE_STATUS}", do not publish. ` +
    "You are being asked only to triage a failed publish attempt and suggest whether it is safe to retry " +
    "automatically or requires human intervention. Respond with valid JSON only — no prose, no markdown fences.";

  const prompt = [
    `Platform: ${platform}`,
    `Error message: ${errorMessage}`,
    "",
    "Output a JSON object with fields: retryable (boolean), reason (string), suggestedAction (string).",
  ].join("\n");

  return { system, prompt, responseHint: "generic" };
}
