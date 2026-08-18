import { getEnv } from "../../config/env.js";
import { childLogger } from "../../utils/logger.js";
import { nowIso } from "../../utils/dates.js";
import { withRetry } from "../../utils/retry.js";
import { assertApproved, type PlatformPublisherAdapter, type PublishRequest } from "./platformPublisher.js";
import type { PublishResult } from "../../types/publish.js";

const log = childLogger("instagramPublisher");
const GRAPH_VERSION = "v20.0";

/**
 * Meta Graph API adapter for Instagram Reels and Carousels.
 *
 * TODO: Requires an Instagram Business or Creator account connected to a
 * Facebook Page, and a Meta app with the `instagram_content_publish`
 * permission (App Review required for production use). This implements the
 * standard two-step container -> publish flow.
 */
export const instagramPublisher: PlatformPublisherAdapter = {
  platform: "multi",
  isMock: false,
  async publish({ row }: PublishRequest): Promise<PublishResult> {
    const blocked = assertApproved(row);
    if (blocked) return blocked;

    const env = getEnv();
    const igUserId = env.INSTAGRAM_BUSINESS_ACCOUNT_ID;
    const isCarousel = row.platform === "instagram_carousel";

    try {
      return await withRetry(async () => {
        // Step 1: create a media container.
        // TODO: for Reels, media_type=REELS + video_url; for Carousels, create per-slide
        // children containers first, then a CAROUSEL parent container referencing them.
        const containerRes = await fetch(
          `https://graph.facebook.com/${GRAPH_VERSION}/${igUserId}/media`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              access_token: env.META_ACCESS_TOKEN,
              caption: row.caption,
              media_type: isCarousel ? "CAROUSEL" : "REELS",
              video_url: isCarousel ? undefined : row.asset_preview_url,
            }),
          }
        );
        if (!containerRes.ok) throw new Error(`Meta container error ${containerRes.status}: ${await containerRes.text()}`);
        const containerJson = (await containerRes.json()) as { id?: string };
        const creationId = containerJson.id;
        if (!creationId) throw new Error("Meta Graph API returned no container id");

        // Step 2: publish the container.
        const publishRes = await fetch(
          `https://graph.facebook.com/${GRAPH_VERSION}/${igUserId}/media_publish`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ access_token: env.META_ACCESS_TOKEN, creation_id: creationId }),
          }
        );
        if (!publishRes.ok) throw new Error(`Meta publish error ${publishRes.status}: ${await publishRes.text()}`);
        const publishJson = (await publishRes.json()) as { id?: string };
        const mediaId = publishJson.id ?? creationId;

        log.info({ contentId: row.content_id, mediaId }, "Instagram post published");

        return {
          contentId: row.content_id,
          platform: row.platform,
          success: true,
          platformPostId: mediaId,
          platformUrl: `https://www.instagram.com/p/${mediaId}/`,
          publishedAt: nowIso(),
          isMock: false,
        };
      });
    } catch (err) {
      return {
        contentId: row.content_id,
        platform: row.platform,
        success: false,
        errorMessage: (err as Error).message,
        publishedAt: nowIso(),
        isMock: false,
      };
    }
  },
};
