import { getEnv } from "../../config/env.js";
import { childLogger } from "../../utils/logger.js";
import { nowIso } from "../../utils/dates.js";
import { withRetry } from "../../utils/retry.js";
import { assertApproved, type PlatformPublisherAdapter, type PublishRequest } from "./platformPublisher.js";
import type { PublishResult } from "../../types/publish.js";

const log = childLogger("linkedinPublisher");

/**
 * LinkedIn Marketing API / UGC Posts API adapter.
 *
 * TODO: Requires either an approved LinkedIn Marketing Developer Platform
 * app (for organization pages) or `w_member_social` permission (for
 * personal profile posts), plus the correct member/organization URN.
 */
export const linkedinPublisher: PlatformPublisherAdapter = {
  platform: "linkedin",
  isMock: false,
  async publish({ row }: PublishRequest): Promise<PublishResult> {
    const blocked = assertApproved(row);
    if (blocked) return blocked;

    const env = getEnv();
    const authorUrn = env.LINKEDIN_ORGANIZATION_ID
      ? `urn:li:organization:${env.LINKEDIN_ORGANIZATION_ID}`
      : `urn:li:person:${env.LINKEDIN_PERSON_ID}`;

    try {
      return await withRetry(async () => {
        const res = await fetch("https://api.linkedin.com/v2/ugcPosts", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${env.LINKEDIN_ACCESS_TOKEN}`,
            "Content-Type": "application/json",
            "X-Restli-Protocol-Version": "2.0.0",
          },
          body: JSON.stringify({
            author: authorUrn,
            lifecycleState: "PUBLISHED",
            specificContent: {
              "com.linkedin.ugc.ShareContent": {
                shareCommentary: { text: row.caption },
                shareMediaCategory: "NONE",
              },
            },
            visibility: { "com.linkedin.ugc.MemberNetworkVisibility": "PUBLIC" },
          }),
        });
        if (!res.ok) throw new Error(`LinkedIn API error ${res.status}: ${await res.text()}`);
        const postId = res.headers.get("x-restli-id") ?? "unknown";

        log.info({ contentId: row.content_id, postId }, "LinkedIn post published");

        return {
          contentId: row.content_id,
          platform: "linkedin" as const,
          success: true,
          platformPostId: postId,
          platformUrl: `https://www.linkedin.com/feed/update/${postId}/`,
          publishedAt: nowIso(),
          isMock: false,
        };
      });
    } catch (err) {
      return {
        contentId: row.content_id,
        platform: "linkedin",
        success: false,
        errorMessage: (err as Error).message,
        publishedAt: nowIso(),
        isMock: false,
      };
    }
  },
};
