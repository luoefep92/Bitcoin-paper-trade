import type { AiCompletionRequest } from "../adapters/ai/aiClient.js";
import type { ScriptWriterInput } from "../types/agents.js";
import { getPlatformRule } from "../config/platformRules.js";

export function buildScriptWriterPrompt(input: ScriptWriterInput): AiCompletionRequest {
  const rule = getPlatformRule(input.platform);

  const system =
    "You are the Script Writer agent on a 7-person AI content creation team. " +
    "Turn an approved idea and hook into a complete platform-native draft: script (for video formats), " +
    "carousel slide copy (for carousels), thread tweets (for X), title/description/chapters (for YouTube " +
    "long-form), caption, hashtags, CTA, optional pinned comment, and optional monetization CTA. " +
    "Writing style: English only, simple, punchy, specific, youth-forward but not cringe, smart, useful, " +
    "skimmable. No corporate filler, no fake urgency, no fake social proof. " +
    `Respect this platform's rules: ${JSON.stringify(rule)}. ` +
    "Respond with valid JSON only that matches the PlatformContentDraft schema — no prose, no markdown fences.";

  const prompt = [
    `Platform: ${input.platform}`,
    `Idea: ${input.idea.title} — ${input.idea.angle}`,
    `Selected hook: ${input.hookSet.bestHook}`,
    `Niche: ${input.trendBrief.niche.niche}`,
    "",
    "Output a PlatformContentDraft JSON object with fields: contentIdeaId, platform, format, title, hook, " +
      "script, caption, carouselSlides[] (if carousel), threadTweets[] (if X thread), chapters[] (if " +
      "long-form), hashtags[], cta, pinnedComment, monetizationCta, description.",
  ].join("\n");

  return {
    system,
    prompt,
    responseHint: "platform_draft",
    context: {
      contentIdeaId: input.idea.id,
      title: input.idea.title,
      platform: input.platform,
      hook: input.hookSet.bestHook,
    },
  };
}
