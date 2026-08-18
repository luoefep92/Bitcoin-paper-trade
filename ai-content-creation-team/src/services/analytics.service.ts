import { analystReportAgent } from "../agents/analyst.agent.js";
import { getApprovalService } from "./approval.service.js";
import { getDb } from "../db/sqlite.js";
import { childLogger } from "../utils/logger.js";
import type { LearningInsight, PerformanceReport } from "../types/analytics.js";

const log = childLogger("analytics.service");

export interface AnalyticsSyncResult {
  reports: PerformanceReport[];
  insights: LearningInsight[];
}

/** Pulls (or mocks) performance metrics for all PUBLISHED rows and derives learning insights. */
export async function syncAnalytics(): Promise<AnalyticsSyncResult> {
  const approval = getApprovalService();
  const publishedRows = await approval.getRowsByStatus("PUBLISHED");

  const { reports, insights } = await analystReportAgent.run({ approvedRows: publishedRows });

  const db = getDb();
  const insertMetric = db.prepare(
    "INSERT OR REPLACE INTO performance_metrics (content_id, platform, collected_at, data) VALUES (?, ?, ?, ?)"
  );
  const tx = db.transaction((rows: PerformanceReport[]) => {
    for (const r of rows) {
      insertMetric.run(r.contentId, r.platform, r.metric.collectedAt, JSON.stringify(r.metric));
    }
  });
  tx(reports);

  log.info({ reports: reports.length, insights: insights.length }, "Analytics sync complete");
  return { reports, insights };
}
