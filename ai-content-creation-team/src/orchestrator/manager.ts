import { discoverNiche, getLatestTrendBrief } from "../services/nicheDiscovery.service.js";
import { planWeek } from "../services/contentCalendar.service.js";
import { runDraftPipeline } from "./pipeline.js";
import { getApprovalService } from "../services/approval.service.js";
import { publishApprovedContent } from "../services/publishing.service.js";
import { syncAnalytics } from "../services/analytics.service.js";
import { generateWeeklyReport } from "../services/learningLoop.service.js";
import { isoWeekLabel } from "../utils/dates.js";
import { childLogger } from "../utils/logger.js";
import type { TrendBrief } from "../types/content.js";
import type { WeeklyReport } from "../types/analytics.js";
import type { ApprovalRow } from "../types/approval.js";
import type { PublishResult } from "../types/publish.js";

const log = childLogger("orchestrator.manager");

async function ensureTrendBrief(): Promise<TrendBrief> {
  const existing = await getLatestTrendBrief();
  if (existing) return existing;
  return discoverNiche();
}

/** `pnpm research` */
export async function runResearch(): Promise<TrendBrief> {
  return discoverNiche();
}

/** `pnpm plan:week` */
export async function runPlanWeek() {
  const trendBrief = await ensureTrendBrief();
  return planWeek(trendBrief, isoWeekLabel());
}

/** `pnpm draft` */
export async function runDraft(): Promise<ApprovalRow[]> {
  const trendBrief = await ensureTrendBrief();
  const ideas = planWeek(trendBrief, isoWeekLabel());
  return runDraftPipeline(ideas, trendBrief);
}

/** `pnpm approval:sync` — no-op sync pass that just reports current sheet/local state. */
export async function runApprovalSync(): Promise<ApprovalRow[]> {
  const approval = getApprovalService();
  const rows = await approval.listRows();
  log.info(
    {
      total: rows.length,
      readyForReview: rows.filter((r) => r.status === "READY_FOR_REVIEW").length,
      approved: rows.filter((r) => r.status === "APPROVED").length,
    },
    "Approval sync complete"
  );
  return rows;
}

/** `pnpm publish:approved` */
export async function runPublishApproved(): Promise<PublishResult[]> {
  return publishApprovedContent();
}

/** `pnpm analytics:sync` */
export async function runAnalyticsSync() {
  return syncAnalytics();
}

/** `pnpm report:weekly` */
export async function runWeeklyReport(): Promise<WeeklyReport> {
  return generateWeeklyReport();
}

/**
 * Full end-to-end lifecycle used by `pnpm run:once` and `pnpm run:cron`:
 * research -> plan -> draft -> (human approves via Sheets, out of band) ->
 * publish anything already APPROVED -> analytics -> weekly report. Never
 * auto-approves content — that step always requires a human.
 */
export async function runOnce(): Promise<{
  trendBrief: TrendBrief;
  ideas: ReturnType<typeof planWeek>;
  draftRows: ApprovalRow[];
  publishResults: PublishResult[];
  report: WeeklyReport;
}> {
  log.info("Starting full pipeline run");
  const trendBrief = await discoverNiche();
  const ideas = planWeek(trendBrief, isoWeekLabel());
  const draftRows = await runDraftPipeline(ideas, trendBrief);
  const publishResults = await publishApprovedContent();
  await syncAnalytics();
  const report = await generateWeeklyReport();
  log.info("Full pipeline run complete");
  return { trendBrief, ideas, draftRows, publishResults, report };
}

/**
 * `pnpm run:mock`: the same lifecycle as runOnce, but additionally
 * simulates a human reviewer approving a sample of drafted rows so the
 * mock run demonstrates publish -> analytics -> report without requiring
 * any manual step.
 */
export async function runMockPipeline(): Promise<{
  trendBrief: TrendBrief;
  ideas: ReturnType<typeof planWeek>;
  draftRows: ApprovalRow[];
  approvedIds: string[];
  publishResults: PublishResult[];
  report: WeeklyReport;
}> {
  log.info("Starting mock end-to-end pipeline run");
  const trendBrief = await discoverNiche();
  const ideas = planWeek(trendBrief, isoWeekLabel());
  const draftRows = await runDraftPipeline(ideas, trendBrief);

  const approval = getApprovalService();
  const approvedIds = await approval.simulateHumanApproval(5);

  const publishResults = await publishApprovedContent();
  await syncAnalytics();
  const report = await generateWeeklyReport();

  log.info(
    { ideas: ideas.length, drafts: draftRows.length, approved: approvedIds.length, published: publishResults.length },
    "Mock end-to-end pipeline run complete"
  );
  return { trendBrief, ideas, draftRows, approvedIds, publishResults, report };
}
