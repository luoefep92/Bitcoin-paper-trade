import { PUBLISHABLE_STATUS } from "../../types/approval.js";
import { nowIso } from "../../utils/dates.js";
import { newId } from "../../utils/ids.js";
import type { PlatformPublisherAdapter, PublishRequest } from "./platformPublisher.js";
import type { PublishResult } from "../../types/publish.js";

/**
 * Simulates publishing without calling any real platform. Still enforces
 * the approval gate so tests and mock runs exercise the real safety rule.
 */
export const mockPublisher: PlatformPublisherAdapter = {
  platform: "multi",
  isMock: true,
  async publish({ row }: PublishRequest): Promise<PublishResult> {
    if (row.status !== PUBLISHABLE_STATUS) {
      return {
        contentId: row.content_id,
        platform: row.platform,
        success: false,
        errorMessage: `Refused to publish: status is "${row.status}", not "${PUBLISHABLE_STATUS}"`,
        publishedAt: nowIso(),
        isMock: true,
      };
    }

    const postId = newId("post");
    return {
      contentId: row.content_id,
      platform: row.platform,
      success: true,
      platformUrl: `https://mock.local/${row.platform}/${postId}`,
      platformPostId: postId,
      publishedAt: nowIso(),
      isMock: true,
    };
  },
};
