import { getAiAdapter } from "../adapters/ai/aiClient.js";
import { getImageAdapter } from "../adapters/image/imageClient.js";
import { buildDesignerPrompt } from "../prompts/designer.prompt.js";
import { DesignBriefSchema, type GeneratedAsset } from "../types/content.js";
import { parseJsonAgainstSchema, stripCodeFences } from "../utils/validation.js";
import { childLogger } from "../utils/logger.js";
import { newId } from "../utils/ids.js";
import type { AgentModule, DesignerInput, DesignerOutput } from "../types/agents.js";

const log = childLogger("designer.agent");

export const designerAgent: AgentModule<DesignerInput, DesignerOutput> = {
  role: "designer",
  async run(input: DesignerInput): Promise<DesignerOutput> {
    const ai = getAiAdapter();
    const image = getImageAdapter();

    const req = buildDesignerPrompt(input);
    const raw = await ai.complete(req);
    const designBrief = parseJsonAgainstSchema(DesignBriefSchema, stripCodeFences(raw));

    const generatedAssets: GeneratedAsset[] = [];
    for (const assetPrompt of designBrief.assetPrompts) {
      const result = await image.generate({
        id: newId("gen"),
        prompt: assetPrompt.prompt,
        aspectRatio: assetPrompt.aspectRatio,
      });
      generatedAssets.push({
        id: newId("asset"),
        promptId: assetPrompt.id,
        url: result.url,
        localPath: result.localPath,
        provider: result.provider,
        isMock: result.isMock,
      });
    }

    log.info(
      { contentIdeaId: input.draft.contentIdeaId, platform: input.draft.platform, assets: generatedAssets.length },
      "Design brief and assets generated"
    );
    return { designBrief, generatedAssets };
  },
};
