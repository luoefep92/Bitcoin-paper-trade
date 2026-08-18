import { hookWriterAgent } from "../agents/hookWriter.agent.js";
import { scriptWriterAgent } from "../agents/scriptWriter.agent.js";
import { getDb } from "../db/sqlite.js";
import { childLogger } from "../utils/logger.js";
import type { ContentIdea, HookSet, PlatformContentDraft, TrendBrief } from "../types/content.js";
import type { Platform } from "../types/platforms.js";

const log = childLogger("contentAdaptation.service");

export interface PlatformAdaptation {
  platform: Platform;
  hookSet: HookSet;
  draft: PlatformContentDraft;
}

/**
 * Transforms one core ContentIdea into platform-native drafts for every
 * platform the idea targets: hooks first (Hook Writer), then a full script/
 * caption/hashtag/CTA draft (Script Writer) per platform.
 */
export async function adaptIdeaToAllPlatforms(
  idea: ContentIdea,
  trendBrief: TrendBrief
): Promise<PlatformAdaptation[]> {
  const results: PlatformAdaptation[] = [];

  for (const platform of idea.targetPlatforms) {
    const { hookSet } = await hookWriterAgent.run({
      trendBrief,
      idea,
      platform,
      desiredEmotion: idea.desiredEmotion,
    });

    const { draft } = await scriptWriterAgent.run({
      idea,
      hookSet,
      platform,
      trendBrief,
    });

    results.push({ platform, hookSet, draft });
  }

  const db = getDb();
  const insertDraft = db.prepare(
    "INSERT OR REPLACE INTO content_drafts (content_id, platform, data, created_at) VALUES (?, ?, ?, datetime('now'))"
  );
  const tx = db.transaction((rows: PlatformAdaptation[]) => {
    for (const r of rows) insertDraft.run(idea.id, r.platform, JSON.stringify(r.draft));
  });
  tx(results);

  log.info({ ideaId: idea.id, platforms: results.map((r) => r.platform) }, "Idea adapted to all target platforms");
  return results;
}
