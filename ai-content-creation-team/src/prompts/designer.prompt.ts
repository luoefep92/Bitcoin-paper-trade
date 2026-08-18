import type { AiCompletionRequest } from "../adapters/ai/aiClient.js";
import type { DesignerInput } from "../types/agents.js";
import { STYLE_SYSTEM } from "../config/styleGuide.js";
import { getPlatformRule } from "../config/platformRules.js";

export function buildDesignerPrompt(input: DesignerInput): AiCompletionRequest {
  const rule = getPlatformRule(input.draft.platform);

  const system =
    "You are the Designer agent on a 7-person AI content creation team. " +
    "Use vibes.so as an aesthetic reference: modern, vibey, youth-forward, clean, bold, energetic, " +
    "high-contrast, internet-native, premium but playful. " +
    `Default style system: ${JSON.stringify(STYLE_SYSTEM)}. ` +
    "Produce a full visual identity and asset direction: palette, typography direction, layout " +
    "principles, motion direction, asset prompts for an image generator, and (depending on format) a " +
    "carousel layout, thumbnail brief, or video overlay direction. " +
    "Respond with valid JSON only that matches the DesignBrief schema — no prose, no markdown fences.";

  const prompt = [
    `Platform: ${input.draft.platform} (aspect ratio: ${rule.aspectRatio})`,
    `Title: ${input.draft.title}`,
    `Hook: ${input.draft.hook}`,
    `Format: ${input.draft.format}`,
    "",
    "Output a DesignBrief JSON object with fields: contentIdeaId, platform, aestheticReference " +
      '("vibes.so"), palette[], typographyDirection, layoutPrinciples[], motionDirection, assetPrompts[] ' +
      "(id, purpose, prompt, aspectRatio), and one of: carouselLayout, thumbnailBrief, videoOverlayDirection.",
  ].join("\n");

  return {
    system,
    prompt,
    responseHint: "design_brief",
    context: { contentIdeaId: input.draft.contentIdeaId, title: input.draft.title, platform: input.draft.platform },
  };
}
