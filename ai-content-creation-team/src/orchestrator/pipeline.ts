import { adaptIdeaToAllPlatforms } from "../services/contentAdaptation.service.js";
import { generateAssetsForDraft } from "../services/asset.service.js";
import { analystScoreAgent } from "../agents/analyst.agent.js";
import { getApprovalService } from "../services/approval.service.js";
import { getDb } from "../db/sqlite.js";
import { contentId } from "../utils/ids.js";
import { nowIso, isoWeekLabel } from "../utils/dates.js";
import { childLogger } from "../utils/logger.js";
import type { ContentIdea, PlatformContentDraft, TrendBrief } from "../types/content.js";
import type { ApprovalRow } from "../types/approval.js";

const log = childLogger("pipeline");

/**
 * The core "draft" pipeline: for every content idea, adapts it to each
 * target platform (Hook Writer + Script Writer), generates a design brief
 * and assets (Designer), scores it (Analyst), and writes a READY_FOR_REVIEW
 * approval row. This is the single function that `pnpm draft` and
 * `pnpm run:mock` both call.
 */
export async function runDraftPipeline(ideas: ContentIdea[], trendBrief: TrendBrief): Promise<ApprovalRow[]> {
  const approval = getApprovalService();
  const db = getDb();
  const insertScore = db.prepare(
    "INSERT OR REPLACE INTO content_scores (content_id, platform, data, created_at) VALUES (?, ?, ?, datetime('now'))"
  );

  const rows: ApprovalRow[] = [];

  for (const idea of ideas) {
    const adaptations = await adaptIdeaToAllPlatforms(idea, trendBrief);

    for (const { platform, draft } of adaptations) {
      const { designBrief, previewUrl } = await generateAssetsForDraft(idea, draft);
      const { score } = await analystScoreAgent.run({ draft, designBrief });
      insertScore.run(idea.id, platform, JSON.stringify(score));

      const row = buildApprovalRow({ idea, draft, trendBrief, designBriefSummary: summarizeDesignBrief(draft), previewUrl });
      rows.push(row);
    }
  }

  await approval.syncDrafts(rows);
  log.info({ ideas: ideas.length, rows: rows.length }, "Draft pipeline complete");
  return rows;
}

function summarizeDesignBrief(draft: PlatformContentDraft): string {
  return `vibes.so-inspired direction for ${draft.platform}: bold headline "${draft.title.slice(0, 40)}", high-contrast gradient, glassy accents.`;
}

function bodyForRow(draft: PlatformContentDraft): string {
  if (draft.threadTweets?.length) return draft.threadTweets.join("\n---\n");
  if (draft.carouselSlides?.length) {
    return draft.carouselSlides.map((s) => `${s.index}. ${s.headline} — ${s.body}`).join("\n");
  }
  return draft.script || draft.caption;
}

function buildApprovalRow(args: {
  idea: ContentIdea;
  draft: PlatformContentDraft;
  trendBrief: TrendBrief;
  designBriefSummary: string;
  previewUrl: string;
}): ApprovalRow {
  const { idea, draft, trendBrief, designBriefSummary, previewUrl } = args;
  const now = nowIso();
  return {
    content_id: contentId(),
    campaign_week: idea.weekOf || isoWeekLabel(),
    platform: draft.platform,
    format: draft.format,
    content_pillar: trendBrief.niche.pillars.find((p) => p.id === idea.pillarId)?.name ?? idea.pillarId,
    niche: trendBrief.niche.niche,
    title: draft.title,
    hook: draft.hook,
    script_or_body: bodyForRow(draft),
    caption: draft.caption,
    hashtags: draft.hashtags.join(" "),
    cta: draft.cta,
    design_brief: designBriefSummary,
    asset_preview_url: previewUrl,
    scheduled_time: "",
    status: "READY_FOR_REVIEW",
    reviewer_notes: "",
    approved_by: "",
    approved_at: "",
    published_url: "",
    platform_post_id: "",
    error_message: "",
    created_at: now,
    updated_at: now,
  };
}
