import { publisherAgent } from "../agents/publisher.agent.js";
import { getApprovalService } from "./approval.service.js";
import { getDb } from "../db/sqlite.js";
import { nowIso } from "../utils/dates.js";
import { childLogger } from "../utils/logger.js";
import type { PublishResult } from "../types/publish.js";

const log = childLogger("publishing.service");

/**
 * Reads only rows whose status is exactly APPROVED, publishes each one
 * through the Publisher agent (which re-checks the gate internally), and
 * writes the result back to the approval store as PUBLISHED or FAILED.
 */
export async function publishApprovedContent(): Promise<PublishResult[]> {
  const approval = getApprovalService();
  const approvedRows = await approval.getApprovedRows();

  if (approvedRows.length === 0) {
    log.info("No rows with status APPROVED — nothing to publish");
    return [];
  }

  const db = getDb();
  const insertResult = db.prepare(
    "INSERT OR REPLACE INTO publish_results (content_id, platform, data, published_at) VALUES (?, ?, ?, ?)"
  );

  const results: PublishResult[] = [];
  for (const row of approvedRows) {
    const { result } = await publisherAgent.run({ row });
    results.push(result);
    insertResult.run(row.content_id, row.platform, JSON.stringify(result), result.publishedAt);

    if (result.success) {
      await approval.updateRow(row.content_id, {
        status: "PUBLISHED",
        published_url: result.platformUrl ?? "",
        platform_post_id: result.platformPostId ?? "",
        error_message: "",
        updated_at: nowIso(),
      });
    } else {
      await approval.updateRow(row.content_id, {
        status: "FAILED",
        error_message: result.errorMessage ?? "Unknown error",
        updated_at: nowIso(),
      });
    }
  }

  log.info(
    { total: results.length, succeeded: results.filter((r) => r.success).length },
    "Publish run complete"
  );
  return results;
}
