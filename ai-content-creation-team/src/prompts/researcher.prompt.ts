import type { AiCompletionRequest } from "../adapters/ai/aiClient.js";
import type { ResearcherInput } from "../types/agents.js";
import { DEFAULT_NICHE_NAME } from "../config/constants.js";

/**
 * Researcher prompt. The model is free to choose which sources to weight
 * (TikTok hashtag trends, IG creator patterns, YouTube trend channels, X
 * threads, LinkedIn creator posts, Google Trends-style signals, Reddit,
 * Product Hunt / app directories, affiliate-friendly niches) — it decides
 * dynamically rather than following a fixed source order.
 */
export function buildResearcherPrompt(
  input: ResearcherInput,
  searchSnippets: string[]
): AiCompletionRequest {
  const system =
    "You are the Researcher agent on a 7-person AI content creation team. " +
    "Your job is to find high-engagement, easily monetizable, youth-forward content opportunities " +
    "across TikTok, Instagram Reels, Instagram Carousels, YouTube Shorts, YouTube long-form, X/Twitter, " +
    "and LinkedIn. You decide which research sources matter most for this run — hashtag trends, " +
    "creator/account patterns, viral threads, Google Trends / Exploding Topics-style signals, Reddit " +
    "signals, Product Hunt / App Store / AI tool directories, and affiliate-friendly or digital-product " +
    "niches are all fair game. Prioritize niches that are high-engagement, monetizable (affiliate, " +
    "digital products, sponsorships, templates, newsletters, courses, tools), repeatable, youth-relevant, " +
    "visually strong, cross-platform adaptable, and low-dependency on personal filming. " +
    `If research is inconclusive, fall back to the niche "${DEFAULT_NICHE_NAME}". ` +
    "Respond with valid JSON only that matches the TrendBrief schema — no prose, no markdown fences.";

  const prompt = [
    `Audience: ${input.audience}`,
    `Language: ${input.language}`,
    `Platforms: ${input.platforms.join(", ")}`,
    `Monetization priority: ${input.monetizationPriority}`,
    input.existingAnalytics?.length
      ? `Existing analytics summary: ${JSON.stringify(input.existingAnalytics).slice(0, 2000)}`
      : "No existing analytics yet — this is a cold start.",
    "Recent research snippets (from the configured search adapter):",
    ...searchSnippets.map((s, i) => `${i + 1}. ${s}`),
    "",
    "Output a TrendBrief JSON object with fields: id, generatedAt, audience, language, summary, niche " +
      "(niche, audience, rationale, monetizationPotential, repeatability, visualPotential, crossPlatformFit, " +
      "pillars[]), platformOpportunities[], competitorPatterns[], hashtagClusters[], hookPatterns[], sourcesUsed[].",
  ].join("\n");

  return { system, prompt, responseHint: "trend_brief", context: { audience: input.audience } };
}
