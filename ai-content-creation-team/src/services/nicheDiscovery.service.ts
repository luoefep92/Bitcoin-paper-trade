import { researcherAgent } from "../agents/researcher.agent.js";
import { ALL_PLATFORMS } from "../types/platforms.js";
import { DEFAULT_AUDIENCE } from "../config/constants.js";
import { getDb } from "../db/sqlite.js";
import { writeJson } from "../utils/files.js";
import { MOCK_DATA_DIR } from "../config/constants.js";
import { join } from "node:path";
import type { TrendBrief } from "../types/content.js";
import type { PerformanceReport } from "../types/analytics.js";
import { childLogger } from "../utils/logger.js";

const log = childLogger("nicheDiscovery.service");
const LATEST_TREND_BRIEF_PATH = join(MOCK_DATA_DIR, "latest-trend-brief.local.json");

/** Runs the Researcher agent and persists the resulting TrendBrief. */
export async function discoverNiche(existingAnalytics?: PerformanceReport[]): Promise<TrendBrief> {
  const { trendBrief } = await researcherAgent.run({
    audience: DEFAULT_AUDIENCE,
    language: "en",
    platforms: ALL_PLATFORMS,
    monetizationPriority: true,
    existingAnalytics,
  });

  const db = getDb();
  db.prepare("INSERT OR REPLACE INTO trend_briefs (id, generated_at, data) VALUES (?, ?, ?)").run(
    trendBrief.id,
    trendBrief.generatedAt,
    JSON.stringify(trendBrief)
  );
  await writeJson(LATEST_TREND_BRIEF_PATH, trendBrief);

  log.info({ niche: trendBrief.niche.niche, pillars: trendBrief.niche.pillars.length }, "Niche discovery complete");
  return trendBrief;
}

export async function getLatestTrendBrief(): Promise<TrendBrief | null> {
  const db = getDb();
  const row = db.prepare("SELECT data FROM trend_briefs ORDER BY generated_at DESC LIMIT 1").get() as
    | { data: string }
    | undefined;
  return row ? (JSON.parse(row.data) as TrendBrief) : null;
}
