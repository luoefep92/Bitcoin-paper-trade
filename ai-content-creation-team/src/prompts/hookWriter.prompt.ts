import type { AiCompletionRequest } from "../adapters/ai/aiClient.js";
import type { HookWriterInput } from "../types/agents.js";
import { getPlatformRule } from "../config/platformRules.js";

export function buildHookWriterPrompt(input: HookWriterInput): AiCompletionRequest {
  const rule = getPlatformRule(input.platform);

  const system =
    "You are the Hook Writer agent on a 7-person AI content creation team. " +
    "Write platform-native hooks that stop the scroll for a Gen Z / Gen Alpha audience. " +
    "Use a mix of hook styles: curiosity gap, contrarian, 'I tried X so you don't have to', POV, " +
    "before/after, mistake avoidance, ranking/list, Gen Z direct address, soft shock, utility-first. " +
    "Guardrails: no fake claims, no fabricated numbers or stats, no manipulative health/finance/safety " +
    "advice, and every hook must feel native to the target platform's voice and length constraints. " +
    "Respond with valid JSON only that matches the HookSet schema — no prose, no markdown fences.";

  const prompt = [
    `Content idea: ${input.idea.title} — ${input.idea.angle}`,
    `Platform: ${input.platform} (caption guidance: ${rule.captionGuidance})`,
    `Desired emotion: ${input.desiredEmotion}`,
    `Niche: ${input.trendBrief.niche.niche}`,
    `Content pillar context: ${input.trendBrief.niche.pillars.map((p) => p.name).join(", ")}`,
    "",
    "Output a HookSet JSON object with fields: contentIdeaId, hooks (exactly 10 short hook strings), " +
      "bestHook, bestHookRationale, platformVariants[] (platform, text, style).",
  ].join("\n");

  return {
    system,
    prompt,
    responseHint: "hook_set",
    context: { contentIdeaId: input.idea.id, title: input.idea.title, platform: input.platform },
  };
}
