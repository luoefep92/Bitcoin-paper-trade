import { getEnv } from "../../config/env.js";
import { childLogger } from "../../utils/logger.js";
import type { PerformanceMetric } from "../../types/analytics.js";
import type { ApprovalRow } from "../../types/approval.js";
import { mockAnalytics } from "./mockAnalytics.js";
import { platformAnalytics } from "./platformAnalytics.js";

const log = childLogger("analyticsClient");

export interface AnalyticsAdapter {
  isMock: boolean;
  fetchMetrics(row: ApprovalRow): Promise<PerformanceMetric>;
}

export function getAnalyticsAdapter(): AnalyticsAdapter {
  const env = getEnv();
  if (env.MOCK_MODE) {
    log.debug("MOCK_MODE enabled — using mock analytics adapter");
    return mockAnalytics;
  }
  return platformAnalytics;
}
