import type { AnalyticsAdapter } from "./analyticsClient.js";
import type { PerformanceMetric } from "../../types/analytics.js";
import type { ApprovalRow } from "../../types/approval.js";
import { nowIso } from "../../utils/dates.js";

function hashToUnit(input: string): number {
  let hash = 0;
  for (let i = 0; i < input.length; i++) hash = (hash * 31 + input.charCodeAt(i)) >>> 0;
  return (hash % 1000) / 1000;
}

/** Fabricates plausible, deterministic engagement metrics for mock mode. */
export const mockAnalytics: AnalyticsAdapter = {
  isMock: true,
  async fetchMetrics(row: ApprovalRow): Promise<PerformanceMetric> {
    const seed = hashToUnit(row.content_id + row.platform);
    const views = Math.round(2000 + seed * 48000);
    const engagementRate = 0.03 + seed * 0.07;

    const metric: PerformanceMetric = {
      contentId: row.content_id,
      platform: row.platform,
      collectedAt: nowIso(),
      views,
      impressions: Math.round(views * 1.4),
      watchTimeSeconds: Math.round(views * (8 + seed * 12)),
      completionRate: Math.min(1, 0.35 + seed * 0.45),
      likes: Math.round(views * engagementRate * 0.6),
      comments: Math.round(views * engagementRate * 0.08),
      shares: Math.round(views * engagementRate * 0.12),
      saves: Math.round(views * engagementRate * 0.15),
      clicks: Math.round(views * engagementRate * 0.05),
      follows: Math.round(views * engagementRate * 0.02),
      revenue: Math.round(views * engagementRate * 0.001 * 100) / 100,
      leads: Math.round(views * engagementRate * 0.004),
    };
    return metric;
  },
};
