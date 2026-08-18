import type { AiCompletionRequest } from "../adapters/ai/aiClient.js";
import type { AnalystScoreInput } from "../types/agents.js";

export function buildAnalystScorePrompt(input: AnalystScoreInput): AiCompletionRequest {
  const system =
    "You are the Analyst agent on a 7-person AI content creation team. " +
    "Score a content draft (0-10 per dimension) before publishing: hook strength, platform fit, clarity, " +
    "shareability, saveability, comment potential, monetization potential, brand fit, visual potential, " +
    "and an overall score. Be honest and specific — do not default to high scores. " +
    "Respond with valid JSON only that matches the ContentScore schema — no prose, no markdown fences.";

  const prompt = [
    `Platform: ${input.draft.platform}`,
    `Title: ${input.draft.title}`,
    `Hook: ${input.draft.hook}`,
    `Caption: ${input.draft.caption}`,
    `Hashtags: ${input.draft.hashtags.join(", ")}`,
    `Design brief palette: ${input.designBrief.palette.join(", ")}`,
    "",
    "Output a ContentScore JSON object with fields: contentIdeaId, platform, hookStrength, platformFit, " +
      "clarity, shareability, saveability, commentPotential, monetizationPotential, brandFit, " +
      "visualPotential, overall, notes.",
  ].join("\n");

  return {
    system,
    prompt,
    responseHint: "content_score",
    context: { contentIdeaId: input.draft.contentIdeaId, platform: input.draft.platform },
  };
}

export function buildLearningInsightsPrompt(summaryContext: string, count = 3): AiCompletionRequest {
  const system =
    "You are the Analyst agent on a 7-person AI content creation team, generating learning insights " +
    "from post-publish performance data to feed back to the Manager for future content planning. " +
    "Respond with valid JSON only: an array of LearningInsight objects — no prose, no markdown fences.";

  const prompt = [
    "Recent performance summary:",
    summaryContext,
    "",
    `Output an array of ${count} LearningInsight objects with fields: id, generatedAt, insight, evidence, ` +
      "recommendedAction, confidence.",
  ].join("\n");

  return { system, prompt, responseHint: "learning_insights", context: { count } };
}
