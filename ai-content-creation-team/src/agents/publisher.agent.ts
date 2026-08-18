import { getPlatformPublisher } from "../adapters/platforms/platformPublisher.js";
import { PUBLISHABLE_STATUS } from "../types/approval.js";
import { nowIso } from "../utils/dates.js";
import { childLogger } from "../utils/logger.js";
import type { AgentModule, PublisherInput, PublisherOutput } from "../types/agents.js";

const log = childLogger("publisher.agent");

/**
 * Publisher agent. Hard rule: if approval status is not exactly APPROVED,
 * do not publish — this check happens here AND again inside every platform
 * adapter, so there is no path to a live publish call without it.
 */
export const publisherAgent: AgentModule<PublisherInput, PublisherOutput> = {
  role: "publisher",
  async run(input: PublisherInput): Promise<PublisherOutput> {
    const { row } = input;

    if (row.status !== PUBLISHABLE_STATUS) {
      log.warn({ contentId: row.content_id, status: row.status }, "Publish blocked: status is not APPROVED");
      return {
        result: {
          contentId: row.content_id,
          platform: row.platform,
          success: false,
          errorMessage: `Refused to publish: status is "${row.status}", not "${PUBLISHABLE_STATUS}"`,
          publishedAt: nowIso(),
          isMock: true,
        },
      };
    }

    const publisher = getPlatformPublisher(row.platform);
    const result = await publisher.publish({ row, assetLocalPath: extractLocalPath(row.asset_preview_url) });

    if (result.success) {
      log.info({ contentId: row.content_id, platform: row.platform, url: result.platformUrl }, "Published");
    } else {
      log.error({ contentId: row.content_id, platform: row.platform, error: result.errorMessage }, "Publish failed");
    }

    return { result };
  },
};

function extractLocalPath(assetPreviewUrl: string): string | undefined {
  return assetPreviewUrl.startsWith("file://") ? assetPreviewUrl.slice("file://".length) : undefined;
}
