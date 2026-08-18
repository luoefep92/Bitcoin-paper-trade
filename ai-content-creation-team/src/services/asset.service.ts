import { designerAgent } from "../agents/designer.agent.js";
import { getDriveClient } from "../adapters/google/driveClient.js";
import { getDb } from "../db/sqlite.js";
import { childLogger } from "../utils/logger.js";
import type { ContentIdea, DesignBrief, GeneratedAsset, PlatformContentDraft } from "../types/content.js";

const log = childLogger("asset.service");

export interface AssetResult {
  designBrief: DesignBrief;
  generatedAssets: GeneratedAsset[];
  /** Best single preview URL for the approval sheet's asset_preview_url column. */
  previewUrl: string;
}

/**
 * Runs the Designer agent for one platform draft, then (if Google Drive is
 * configured) uploads the first generated asset there for a shareable
 * preview link; otherwise falls back to the local file:// path.
 */
export async function generateAssetsForDraft(idea: ContentIdea, draft: PlatformContentDraft): Promise<AssetResult> {
  const { designBrief, generatedAssets } = await designerAgent.run({ draft, idea });

  let previewUrl = generatedAssets[0]?.url ?? "";
  const drive = getDriveClient();
  const firstLocal = generatedAssets[0]?.localPath;
  if (drive && firstLocal) {
    try {
      const mimeType = firstLocal.endsWith(".png") ? "image/png" : "image/svg+xml";
      previewUrl = await drive.uploadAsset(firstLocal, mimeType);
    } catch (err) {
      log.warn({ err }, "Failed to upload asset preview to Google Drive — falling back to local path");
    }
  }

  const db = getDb();
  db.prepare(
    "INSERT OR REPLACE INTO design_briefs (content_id, platform, data, created_at) VALUES (?, ?, ?, datetime('now'))"
  ).run(draft.contentIdeaId, draft.platform, JSON.stringify({ designBrief, generatedAssets }));

  return { designBrief, generatedAssets, previewUrl };
}
