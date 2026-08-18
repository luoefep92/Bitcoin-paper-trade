import { google } from "googleapis";
import { getEnv } from "../../config/env.js";
import { childLogger } from "../../utils/logger.js";
import { nowIso } from "../../utils/dates.js";
import { withRetry } from "../../utils/retry.js";
import { assertApproved, type PlatformPublisherAdapter, type PublishRequest } from "./platformPublisher.js";
import type { PublishResult } from "../../types/publish.js";

const log = childLogger("youtubePublisher");

/**
 * YouTube Data API v3 adapter for Shorts and long-form uploads.
 *
 * TODO: Requires an OAuth2 client with the channel owner's consent
 * (`youtube.upload` scope) and the channel to be in good standing.
 * Shorts vs. long-form is determined by aspect ratio/duration on YouTube's
 * side, not by an explicit API flag — upload a vertical <=60s video for it
 * to be treated as a Short.
 */
export const youtubePublisher: PlatformPublisherAdapter = {
  platform: "multi",
  isMock: false,
  async publish({ row, assetLocalPath }: PublishRequest): Promise<PublishResult> {
    const blocked = assertApproved(row);
    if (blocked) return blocked;

    const env = getEnv();
    try {
      return await withRetry(async () => {
        const oauth2Client = new google.auth.OAuth2(env.YOUTUBE_CLIENT_ID, env.YOUTUBE_CLIENT_SECRET);
        oauth2Client.setCredentials({ refresh_token: env.YOUTUBE_REFRESH_TOKEN });
        const youtube = google.youtube({ version: "v3", auth: oauth2Client });

        if (!assetLocalPath) {
          throw new Error(
            "YouTube upload requires a local video file path (assetLocalPath) — none was provided. " +
              "TODO: wire up video rendering before calling this publisher in production."
          );
        }

        const { createReadStream } = await import("node:fs");
        const res = await youtube.videos.insert({
          part: ["snippet", "status"],
          requestBody: {
            snippet: {
              title: row.title,
              description: row.script_or_body,
              tags: row.hashtags.split(/[,\s]+/).filter(Boolean),
            },
            status: { privacyStatus: "private" }, // TODO: switch to "public" once verified end-to-end.
          },
          media: { body: createReadStream(assetLocalPath) },
        });

        const videoId = res.data.id ?? "unknown";
        log.info({ contentId: row.content_id, videoId }, "YouTube video uploaded");

        return {
          contentId: row.content_id,
          platform: row.platform,
          success: true,
          platformPostId: videoId,
          platformUrl: `https://www.youtube.com/watch?v=${videoId}`,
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
