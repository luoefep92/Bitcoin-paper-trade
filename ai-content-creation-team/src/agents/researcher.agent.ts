import { getAiAdapter } from "../adapters/ai/aiClient.js";
import { getSearchAdapter } from "../adapters/search/searchClient.js";
import { buildResearcherPrompt } from "../prompts/researcher.prompt.js";
import { TrendBriefSchema } from "../types/content.js";
import { parseJsonAgainstSchema, stripCodeFences } from "../utils/validation.js";
import { childLogger } from "../utils/logger.js";
import type { AgentModule, ResearcherInput, ResearcherOutput } from "../types/agents.js";

const log = childLogger("researcher.agent");

const DEFAULT_QUERIES = [
  "high engagement TikTok hashtags Gen Z 2026",
  "trending Instagram Reels creator patterns youth",
  "YouTube Shorts trend topics students creators",
  "viral X Twitter threads AI productivity",
  "LinkedIn creator posts AI productivity career",
  "monetizable digital product niches for young creators",
];

export const researcherAgent: AgentModule<ResearcherInput, ResearcherOutput> = {
  role: "researcher",
  async run(input: ResearcherInput): Promise<ResearcherOutput> {
    const search = getSearchAdapter();
    const ai = getAiAdapter();

    log.info({ provider: search.name }, "Researcher gathering signals");
    const results = await Promise.all(DEFAULT_QUERIES.map((q) => search.search(q)));
    const snippets = results.flat().map((r) => `${r.title}: ${r.snippet} (${r.url})`);

    const req = buildResearcherPrompt(input, snippets);
    const raw = await ai.complete(req);
    const trendBrief = parseJsonAgainstSchema(TrendBriefSchema, stripCodeFences(raw));

    log.info({ niche: trendBrief.niche.niche }, "Researcher selected niche");
    return { trendBrief };
  },
};
