import { getAiAdapter } from "../adapters/ai/aiClient.js";
import { buildHookWriterPrompt } from "../prompts/hookWriter.prompt.js";
import { HookSetSchema } from "../types/content.js";
import { parseJsonAgainstSchema, stripCodeFences } from "../utils/validation.js";
import { childLogger } from "../utils/logger.js";
import type { AgentModule, HookWriterInput, HookWriterOutput } from "../types/agents.js";

const log = childLogger("hookWriter.agent");

export const hookWriterAgent: AgentModule<HookWriterInput, HookWriterOutput> = {
  role: "hook_writer",
  async run(input: HookWriterInput): Promise<HookWriterOutput> {
    const ai = getAiAdapter();
    const req = buildHookWriterPrompt(input);
    const raw = await ai.complete(req);
    const hookSet = parseJsonAgainstSchema(HookSetSchema, stripCodeFences(raw));
    log.info({ contentIdeaId: input.idea.id, platform: input.platform, bestHook: hookSet.bestHook }, "Hooks generated");
    return { hookSet };
  },
};
