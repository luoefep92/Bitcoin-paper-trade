import { getAiAdapter } from "../adapters/ai/aiClient.js";
import { buildScriptWriterPrompt } from "../prompts/scriptWriter.prompt.js";
import { PlatformContentDraftSchema } from "../types/content.js";
import { parseJsonAgainstSchema, stripCodeFences } from "../utils/validation.js";
import { childLogger } from "../utils/logger.js";
import type { AgentModule, ScriptWriterInput, ScriptWriterOutput } from "../types/agents.js";

const log = childLogger("scriptWriter.agent");

export const scriptWriterAgent: AgentModule<ScriptWriterInput, ScriptWriterOutput> = {
  role: "script_writer",
  async run(input: ScriptWriterInput): Promise<ScriptWriterOutput> {
    const ai = getAiAdapter();
    const req = buildScriptWriterPrompt(input);
    const raw = await ai.complete(req);
    const draft = parseJsonAgainstSchema(PlatformContentDraftSchema, stripCodeFences(raw));
    log.info({ contentIdeaId: input.idea.id, platform: input.platform }, "Draft written");
    return { draft };
  },
};
