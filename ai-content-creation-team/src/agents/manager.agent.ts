import { getAiAdapter } from "../adapters/ai/aiClient.js";
import { buildManagerWeeklyPlanPrompt } from "../prompts/manager.prompt.js";
import { childLogger } from "../utils/logger.js";
import { newId } from "../utils/ids.js";
import { PUBLISHABLE_STATUS, type ApprovalRow } from "../types/approval.js";
import type { LearningInsight } from "../types/analytics.js";

const log = childLogger("manager.agent");

export interface OptimizationDecision {
  id: string;
  basedOnInsightId: string;
  decision: string;
  appliesTo: "pillar_selection" | "hook_style" | "platform_mix" | "format" | "cta";
}

/**
 * The Manager agent's narrow, model-backed responsibilities: turning
 * Analyst insights into concrete optimization decisions, and producing a
 * human-readable weekly plan summary. The heavier orchestration logic
 * (pipeline sequencing, calendar building, status transitions) lives in
 * src/orchestrator/manager.ts, which calls this agent as one step.
 */
export const managerAgent = {
  role: "manager" as const,

  /**
   * Hard rule enforced everywhere the Manager touches approval state: only
   * rows whose status is exactly APPROVED are eligible to be handed to the
   * Publisher. Everything else is filtered out and logged.
   */
  filterPublishable(rows: ApprovalRow[]): ApprovalRow[] {
    const eligible = rows.filter((r) => r.status === PUBLISHABLE_STATUS);
    const skipped = rows.length - eligible.length;
    if (skipped > 0) {
      log.info({ skipped }, `Skipped ${skipped} row(s) not in "${PUBLISHABLE_STATUS}" status`);
    }
    return eligible;
  },

  turnInsightsIntoDecisions(insights: LearningInsight[]): OptimizationDecision[] {
    return insights.map((insight) => ({
      id: newId("decision"),
      basedOnInsightId: insight.id,
      decision: insight.recommendedAction,
      appliesTo: classifyInsight(insight),
    }));
  },

  async summarizeWeeklyPlan(context: string): Promise<string> {
    const ai = getAiAdapter();
    const req = buildManagerWeeklyPlanPrompt(context);
    try {
      const raw = await ai.complete(req);
      return raw;
    } catch (err) {
      log.warn({ err }, "Weekly plan summary generation failed — continuing without narrative summary");
      return context;
    }
  },
};

function classifyInsight(insight: LearningInsight): OptimizationDecision["appliesTo"] {
  const text = `${insight.insight} ${insight.recommendedAction}`.toLowerCase();
  if (text.includes("hook")) return "hook_style";
  if (text.includes("platform")) return "platform_mix";
  if (text.includes("cta") || text.includes("call to action")) return "cta";
  if (text.includes("format") || text.includes("carousel") || text.includes("thread")) return "format";
  return "pillar_selection";
}
