import { getAiAdapter } from "../adapters/ai/aiClient.js";
import { getAnalyticsAdapter } from "../adapters/analytics/analyticsClient.js";
import { buildAnalystScorePrompt, buildLearningInsightsPrompt } from "../prompts/analyst.prompt.js";
import { ContentScoreSchema } from "../types/analytics.js";
import { parseJsonAgainstSchema, stripCodeFences } from "../utils/validation.js";
import { childLogger } from "../utils/logger.js";
import { newId } from "../utils/ids.js";
import type {
  AgentModule,
  AnalystScoreInput,
  AnalystScoreOutput,
  AnalystReportInput,
  AnalystReportOutput,
} from "../types/agents.js";
import type { LearningInsight, PerformanceReport } from "../types/analytics.js";
import { z } from "zod";

const log = childLogger("analyst.agent");

/** Scores a draft before publishing. */
export const analystScoreAgent: AgentModule<AnalystScoreInput, AnalystScoreOutput> = {
  role: "analyst",
  async run(input: AnalystScoreInput): Promise<AnalystScoreOutput> {
    const ai = getAiAdapter();
    const req = buildAnalystScorePrompt(input);
    const raw = await ai.complete(req);
    const score = parseJsonAgainstSchema(ContentScoreSchema, stripCodeFences(raw));
    log.info({ contentIdeaId: input.draft.contentIdeaId, overall: score.overall }, "Content scored");
    return { score };
  },
};

const LearningInsightArraySchema = z.array(
  z.object({
    id: z.string(),
    generatedAt: z.string(),
    insight: z.string(),
    evidence: z.string(),
    recommendedAction: z.string(),
    confidence: z.enum(["low", "medium", "high"]),
  })
);

/** Collects/mocks performance metrics for approved+published rows and derives insights. */
export const analystReportAgent: AgentModule<AnalystReportInput, AnalystReportOutput> = {
  role: "analyst",
  async run(input: AnalystReportInput): Promise<AnalystReportOutput> {
    const analytics = getAnalyticsAdapter();
    const ai = getAiAdapter();

    const reports: PerformanceReport[] = [];
    for (const row of input.approvedRows) {
      if (row.status !== "PUBLISHED") continue;
      const metric = await analytics.fetchMetrics(row);
      reports.push({
        contentId: row.content_id,
        platform: row.platform,
        metric,
        summary: `${row.platform}: ${metric.views} views, ${metric.likes} likes, ${metric.saves} saves.`,
      });
    }

    const summaryContext = reports.map((r) => r.summary).join("\n") || "No published content yet.";
    const req = buildLearningInsightsPrompt(summaryContext, Math.min(5, Math.max(1, reports.length || 1)));
    const raw = await ai.complete(req);
    const insights = parseJsonAgainstSchema(LearningInsightArraySchema, stripCodeFences(raw)) as LearningInsight[];

    log.info({ reports: reports.length, insights: insights.length }, "Analyst report generated");
    return { reports, insights };
  },
};

export function newInsightId(): string {
  return newId("insight");
}
