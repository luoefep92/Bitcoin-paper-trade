import { childLogger } from "../../utils/logger.js";
import { nowIso } from "../../utils/dates.js";
import type { AnalyticsAdapter } from "./analyticsClient.js";
import type { PerformanceMetric } from "../../types/analytics.js";
import type { ApprovalRow } from "../../types/approval.js";
import { mockAnalytics } from "./mockAnalytics.js";

const log = childLogger("platformAnalytics");

/**
 * Real analytics aggregator. Each platform exposes performance data through
 * a different API (TikTok Display API, Meta Insights API, YouTube Analytics
 * API, X API usage metrics, LinkedIn analytics). Implementing all five is
 * out of scope for this scaffold — this adapter routes per-platform and
 * currently falls back to the mock metrics generator with a clear TODO per
 * platform so the analytics pipeline still runs end-to-end.
 */
export const platformAnalytics: AnalyticsAdapter = {
  isMock: false,
  async fetchMetrics(row: ApprovalRow): Promise<PerformanceMetric> {
    switch (row.platform) {
      case "tiktok":
        // TODO: call TikTok Display API / Video List API for view/like/comment/share counts.
        break;
      case "instagram_reels":
      case "instagram_carousel":
        // TODO: call Meta Graph API `/{media-id}/insights` for reach, saves, shares.
        break;
      case "youtube_shorts":
      case "youtube_long":
        // TODO: call YouTube Analytics API (reports.query) for views, watch time, retention.
        break;
      case "x":
        // TODO: call X API v2 tweet public_metrics / non_public_metrics.
        break;
      case "linkedin":
        // TODO: call LinkedIn Analytics API (organizationalEntityShareStatistics).
        break;
    }
    log.warn({ platform: row.platform }, "Real analytics adapter not yet implemented for this platform — using mock metrics");
    const metric = await mockAnalytics.fetchMetrics(row);
    return { ...metric, collectedAt: nowIso() };
  },
};
