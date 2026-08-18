import type { AiCompletionRequest } from "../adapters/ai/aiClient.js";
import { NEVER_PUBLISH_WITHOUT_APPROVAL } from "../config/constants.js";

/**
 * The Manager doesn't generate structured content itself in this scaffold
 * (it orchestrates the other agents' outputs), but this prompt is provided
 * for weekly-plan narrative summaries and optimization decisions when a
 * real AI provider is configured.
 */
export function buildManagerWeeklyPlanPrompt(context: string): AiCompletionRequest {
  const system =
    "You are the Manager agent on a 7-person AI content creation team. You orchestrate the Researcher, " +
    "Hook Writer, Script Writer, Designer, and Analyst, maintain the content calendar, assign work, " +
    "enforce approval gates, and improve the system based on analytics. " +
    `Hard rule: ${NEVER_PUBLISH_WITHOUT_APPROVAL} You never move content to a publishable state yourself — ` +
    "only a human marking a row APPROVED in the approval sheet can do that. " +
    "Respond with valid JSON only — no prose, no markdown fences.";

  const prompt = [
    "Context for this week's plan:",
    context,
    "",
    "Output a short JSON object with fields: weekOf, focusPillars[], notes.",
  ].join("\n");

  return { system, prompt, responseHint: "generic" };
}
