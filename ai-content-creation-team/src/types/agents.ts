import type { TrendBrief, ContentIdea, HookSet, PlatformContentDraft, DesignBrief, GeneratedAsset } from "./content.js";
import type { ContentScore, PerformanceReport, LearningInsight } from "./analytics.js";
import type { ApprovalRow } from "./approval.js";
import type { PublishResult } from "./publish.js";
import type { Platform } from "./platforms.js";

export const AGENT_ROLES = [
  "researcher",
  "hook_writer",
  "script_writer",
  "designer",
  "analyst",
  "manager",
  "publisher",
] as const;
export type AgentRole = (typeof AGENT_ROLES)[number];

export interface ResearcherInput {
  audience: string;
  language: "en";
  platforms: Platform[];
  monetizationPriority: boolean;
  existingAnalytics?: PerformanceReport[];
}
export interface ResearcherOutput {
  trendBrief: TrendBrief;
}

export interface HookWriterInput {
  trendBrief: TrendBrief;
  idea: ContentIdea;
  platform: Platform;
  desiredEmotion: string;
}
export interface HookWriterOutput {
  hookSet: HookSet;
}

export interface ScriptWriterInput {
  idea: ContentIdea;
  hookSet: HookSet;
  platform: Platform;
  trendBrief: TrendBrief;
}
export interface ScriptWriterOutput {
  draft: PlatformContentDraft;
}

export interface DesignerInput {
  draft: PlatformContentDraft;
  idea: ContentIdea;
}
export interface DesignerOutput {
  designBrief: DesignBrief;
  generatedAssets: GeneratedAsset[];
}

export interface AnalystScoreInput {
  draft: PlatformContentDraft;
  designBrief: DesignBrief;
}
export interface AnalystScoreOutput {
  score: ContentScore;
}

export interface AnalystReportInput {
  approvedRows: ApprovalRow[];
}
export interface AnalystReportOutput {
  reports: PerformanceReport[];
  insights: LearningInsight[];
}

export interface ManagerRunInput {
  businessGoal: string;
}

export interface PublisherInput {
  row: ApprovalRow;
}
export interface PublisherOutput {
  result: PublishResult;
}

/** Base contract every agent module implements for observability/testing. */
export interface AgentModule<I, O> {
  role: AgentRole;
  run(input: I): Promise<O>;
}
