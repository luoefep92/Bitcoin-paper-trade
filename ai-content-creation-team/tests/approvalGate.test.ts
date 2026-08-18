import { describe, it, expect } from "vitest";
import { publisherAgent } from "../src/agents/publisher.agent.js";
import { canTransition, isPublishable } from "../src/orchestrator/stateMachine.js";
import type { ApprovalRow } from "../src/types/approval.js";

function baseRow(overrides: Partial<ApprovalRow> = {}): ApprovalRow {
  const now = new Date().toISOString();
  return {
    content_id: "content_test01",
    campaign_week: "2026-W02",
    platform: "tiktok",
    format: "short_video",
    content_pillar: "AI Tool Breakdowns",
    niche: "AI-powered glow-up for students and young creators",
    title: "Test title",
    hook: "Test hook",
    script_or_body: "Test script",
    caption: "Test caption",
    hashtags: "#test",
    cta: "Save this",
    design_brief: "Test design brief",
    asset_preview_url: "file://outputs/assets/test.svg",
    scheduled_time: "",
    status: "READY_FOR_REVIEW",
    reviewer_notes: "",
    approved_by: "",
    approved_at: "",
    published_url: "",
    platform_post_id: "",
    error_message: "",
    created_at: now,
    updated_at: now,
    ...overrides,
  };
}

describe("approval gate", () => {
  it("refuses to publish when status is not APPROVED", async () => {
    for (const status of ["IDEA", "DRAFTING", "READY_FOR_REVIEW", "REVISION_REQUESTED", "SCHEDULED", "PUBLISHED", "FAILED", "ARCHIVED"] as const) {
      const { result } = await publisherAgent.run({ row: baseRow({ status }) });
      expect(result.success).toBe(false);
      expect(result.errorMessage).toMatch(/not "APPROVED"/);
    }
  });

  it("publishes only when status is exactly APPROVED", async () => {
    const { result } = await publisherAgent.run({ row: baseRow({ status: "APPROVED" }) });
    expect(result.success).toBe(true);
    expect(result.platformUrl).toBeTruthy();
    expect(result.platformPostId).toBeTruthy();
  });

  it("isPublishable is true only for APPROVED", () => {
    expect(isPublishable("APPROVED")).toBe(true);
    expect(isPublishable("READY_FOR_REVIEW")).toBe(false);
    expect(isPublishable("SCHEDULED")).toBe(false);
  });

  it("state machine forbids jumping straight from IDEA to APPROVED", () => {
    expect(canTransition("IDEA", "APPROVED")).toBe(false);
    expect(canTransition("READY_FOR_REVIEW", "APPROVED")).toBe(true);
  });
});
