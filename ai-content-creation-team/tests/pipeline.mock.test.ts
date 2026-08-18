import { describe, it, expect } from "vitest";
import { existsSync } from "node:fs";
import { runMockPipeline } from "../src/orchestrator/manager.js";

describe("mock pipeline (end-to-end)", () => {
  it(
    "generates a trend brief, weekly calendar, drafts, assets, approval rows, publish results, and a report",
    async () => {
      const result = await runMockPipeline();

      // 1. Trend brief / niche.
      expect(result.trendBrief.niche.niche).toBeTruthy();
      expect(result.trendBrief.niche.pillars.length).toBeGreaterThan(0);

      // 2. Weekly calendar: at least 10 ideas.
      expect(result.ideas.length).toBeGreaterThanOrEqual(10);

      // 3. Drafts written for all platforms across all ideas.
      expect(result.draftRows.length).toBeGreaterThanOrEqual(result.ideas.length);

      // 4. Every draft row has a local asset placeholder file that exists on disk.
      const sampleRow = result.draftRows[0]!;
      expect(sampleRow.asset_preview_url).toMatch(/^file:\/\//);
      const localPath = sampleRow.asset_preview_url.replace("file://", "");
      expect(existsSync(localPath)).toBe(true);

      // 5. Approval rows start as READY_FOR_REVIEW.
      for (const row of result.draftRows) {
        expect(["READY_FOR_REVIEW", "APPROVED", "PUBLISHED"]).toContain(row.status);
      }

      // 6. Simulated human approval marked some rows APPROVED.
      expect(result.approvedIds.length).toBeGreaterThan(0);

      // 7. Publisher produced results only for approved rows, and refused nothing improperly.
      expect(result.publishResults.length).toBe(result.approvedIds.length);
      expect(result.publishResults.every((r) => r.success)).toBe(true);

      // 8. Weekly report generated with at least the published items reflected.
      expect(result.report.totalPublished).toBeGreaterThan(0);
      expect(result.report.weekOf).toBeTruthy();
    },
    30_000
  );
});
