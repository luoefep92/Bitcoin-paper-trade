import { getEnv } from "../../config/env.js";
import { childLogger } from "../../utils/logger.js";
import type { Platform } from "../../types/platforms.js";
import { PUBLISHABLE_STATUS, type ApprovalRow } from "../../types/approval.js";
import type { PublishResult } from "../../types/publish.js";
import { nowIso } from "../../utils/dates.js";
import { mockPublisher } from "./mockPublisher.js";
import { tiktokPublisher } from "./tiktokPublisher.js";
import { instagramPublisher } from "./instagramPublisher.js";
import { youtubePublisher } from "./youtubePublisher.js";
import { xPublisher } from "./xPublisher.js";
import { linkedinPublisher } from "./linkedinPublisher.js";

const log = childLogger("platformPublisher");

export interface PublishRequest {
  row: ApprovalRow;
  assetLocalPath?: string;
}

export interface PlatformPublisherAdapter {
  platform: Platform | "multi";
  isMock: boolean;
  publish(req: PublishRequest): Promise<PublishResult>;
}

const REAL_PUBLISHERS: Record<Platform, PlatformPublisherAdapter> = {
  tiktok: tiktokPublisher,
  instagram_reels: instagramPublisher,
  instagram_carousel: instagramPublisher,
  youtube_shorts: youtubePublisher,
  youtube_long: youtubePublisher,
  x: xPublisher,
  linkedin: linkedinPublisher,
};

function hasCredentials(platform: Platform): boolean {
  const env = getEnv();
  switch (platform) {
    case "tiktok":
      return Boolean(env.TIKTOK_ACCESS_TOKEN && env.TIKTOK_OPEN_ID);
    case "instagram_reels":
    case "instagram_carousel":
      return Boolean(env.META_ACCESS_TOKEN && env.INSTAGRAM_BUSINESS_ACCOUNT_ID);
    case "youtube_shorts":
    case "youtube_long":
      return Boolean(env.YOUTUBE_REFRESH_TOKEN && env.YOUTUBE_CHANNEL_ID);
    case "x":
      return Boolean(env.X_ACCESS_TOKEN && env.X_ACCESS_TOKEN_SECRET);
    case "linkedin":
      return Boolean(env.LINKEDIN_ACCESS_TOKEN && (env.LINKEDIN_ORGANIZATION_ID || env.LINKEDIN_PERSON_ID));
  }
}

/** Resolves the correct publisher adapter for a platform, falling back to mock. */
export function getPlatformPublisher(platform: Platform): PlatformPublisherAdapter {
  const env = getEnv();
  if (env.MOCK_MODE) {
    log.debug({ platform }, "MOCK_MODE enabled — using mock publisher");
    return mockPublisher;
  }
  if (hasCredentials(platform)) {
    return REAL_PUBLISHERS[platform];
  }
  log.warn({ platform }, "Missing platform credentials — falling back to mock publisher");
  return mockPublisher;
}

/**
 * Hard safety gate shared by every real platform publisher: if the row is
 * not exactly APPROVED, publishing must not proceed. Returns a failed
 * PublishResult when blocked, or null when it's safe to continue.
 */
export function assertApproved(row: ApprovalRow): PublishResult | null {
  if (row.status !== PUBLISHABLE_STATUS) {
    return {
      contentId: row.content_id,
      platform: row.platform,
      success: false,
      errorMessage: `Refused to publish: status is "${row.status}", not "${PUBLISHABLE_STATUS}"`,
      publishedAt: nowIso(),
      isMock: false,
    };
  }
  return null;
}
