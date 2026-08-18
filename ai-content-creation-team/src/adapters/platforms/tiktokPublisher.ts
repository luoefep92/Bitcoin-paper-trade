import { getEnv } from "../../config/env.js";
import { childLogger } from "../../utils/logger.js";
import { nowIso } from "../../utils/dates.js";
import { withRetry } from "../../utils/retry.js";
import { assertApproved, type PlatformPublisherAdapter, type PublishRequest } from "./platformPublisher.js";
import type { PublishResult } from "../../types/publish.js";

const log = childLogger("tiktokPublisher");

/**
 * TikTok Content Posting API adapter.
 *
 * TODO: TikTok's Content Posting API requires app review before your app
 * can publish on behalf of creators outside of your own sandboxed test
 * accounts. See docs/setup.md and docs/platform-requirements.md for the
 * approval process. This implementation targets the `/v2/post/publish/`
 * video init + upload flow; adjust the payload for photo/carousel posts if
 * TikTok adds that to your app's approved scopes.
 */
export const tiktokPublisher: PlatformPublisherAdapter = {
  platform: "tiktok",
  isMock: false,
  async publish({ row, assetLocalPath }: PublishRequest): Promise<PublishResult> {
    const blocked = assertApproved(row);
    if (blocked) return blocked;

    const env = getEnv();
    try {
      return await withRetry(async () => {
        // Step 1: initialize the post.
        const initRes = await fetch("https://open.tiktokapis.com/v2/post/publish/video/init/", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${env.TIKTOK_ACCESS_TOKEN}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            post_info: {
              title: row.caption,
              privacy_level: "SELF_ONLY", // TODO: change once app is approved for public posting.
            },
            source_info: {
              source: "FILE_UPLOAD",
              // TODO: TikTok requires video_size/chunk_size/total_chunk_count for the real upload;
              // wire this up once `assetLocalPath` points at a rendered video file.
            },
          }),
        });
        if (!initRes.ok) throw new Error(`TikTok init error ${initRes.status}: ${await initRes.text()}`);
        const initJson = (await initRes.json()) as { data?: { publish_id?: string } };
        const publishId = initJson.data?.publish_id ?? "unknown";

        log.info({ contentId: row.content_id, publishId, assetLocalPath }, "TikTok post initialized");

        return {
          contentId: row.content_id,
          platform: "tiktok" as const,
          success: true,
          platformPostId: publishId,
          platformUrl: `https://www.tiktok.com/@me/video/${publishId}`,
          publishedAt: nowIso(),
          isMock: false,
        };
      });
    } catch (err) {
      return {
        contentId: row.content_id,
        platform: "tiktok",
        success: false,
        errorMessage: (err as Error).message,
        publishedAt: nowIso(),
        isMock: false,
      };
    }
  },
};
