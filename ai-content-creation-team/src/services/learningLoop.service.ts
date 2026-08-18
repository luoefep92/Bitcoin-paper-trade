import { join } from "node:path";
import { managerAgent } from "../agents/manager.agent.js";
import { getApprovalService } from "./approval.service.js";
import { syncAnalytics } from "./analytics.service.js";
import { getDb } from "../db/sqlite.js";
import { writeTextFile, writeJson } from "../utils/files.js";
import { nowIso, isoWeekLabel } from "../utils/dates.js";
import { OUTPUT_DIRS } from "../config/constants.js";
import { childLogger } from "../utils/logger.js";
import type { WeeklyReport } from "../types/analytics.js";

const log = childLogger("learningLoop.service");

/**
 * Closes the feedback loop: syncs analytics, turns Analyst insights into
 * Manager optimization decisions, and writes a weekly report to both SQLite
 * and outputs/reports/ as markdown for humans to read.
 */
export async function generateWeeklyReport(weekOf: string = isoWeekLabel()): Promise<WeeklyReport> {
  const approval = getApprovalService();
  const allRows = await approval.listRows();
  const { reports, insights } = await syncAnalytics();
  const decisions = managerAgent.turnInsightsIntoDecisions(insights);

  const totalPublished = allRows.filter((r) => r.status === "PUBLISHED").length;
  const totalApproved = allRows.filter((r) => r.status === "APPROVED").length;
  const totalFailed = allRows.filter((r) => r.status === "FAILED").length;

  const topContent = [...reports]
    .sort((a, b) => b.metric.views - a.metric.views)
    .slice(0, 5)
    .map((r) => ({
      contentId: r.contentId,
      platform: r.platform,
      highlight: `${r.metric.views} views, ${r.metric.likes} likes, ${r.metric.saves} saves`,
    }));

  const report: WeeklyReport = {
    weekOf,
    generatedAt: nowIso(),
    totalPublished,
    totalApproved,
    totalFailed,
    topContent,
    insights,
    nextWeekRecommendations: decisions.map((d) => d.decision),
  };

  const db = getDb();
  db.prepare("INSERT OR REPLACE INTO weekly_reports (week_of, data, generated_at) VALUES (?, ?, ?)").run(
    report.weekOf,
    JSON.stringify(report),
    report.generatedAt
  );

  await writeJson(join(OUTPUT_DIRS.reports, `${weekOf}.json`), report);
  await writeTextFile(join(OUTPUT_DIRS.reports, `${weekOf}.md`), renderMarkdown(report));

  log.info({ weekOf, totalPublished, insights: insights.length }, "Weekly report generated");
  return report;
}

function renderMarkdown(report: WeeklyReport): string {
  const lines = [
    `# Weekly Report — ${report.weekOf}`,
    "",
    `Generated: ${report.generatedAt}`,
    "",
    "## Summary",
    `- Published: ${report.totalPublished}`,
    `- Approved (awaiting publish): ${report.totalApproved}`,
    `- Failed: ${report.totalFailed}`,
    "",
    "## Top Content",
    ...report.topContent.map((c) => `- [${c.platform}] ${c.contentId} — ${c.highlight}`),
    "",
    "## Learning Insights",
    ...report.insights.map((i) => `- **${i.insight}** (confidence: ${i.confidence})\n  - Evidence: ${i.evidence}\n  - Action: ${i.recommendedAction}`),
    "",
    "## Recommendations for Next Week",
    ...report.nextWeekRecommendations.map((r) => `- ${r}`),
  ];
  return lines.join("\n");
}
