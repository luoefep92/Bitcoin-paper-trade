import { z } from "zod";
import { PlatformSchema } from "./platforms.js";

/**
 * Lifecycle status for a single piece of content, from idea to publish.
 * Publishing is only ever allowed when status is exactly "APPROVED".
 */
export const ApprovalStatusSchema = z.enum([
  "IDEA",
  "DRAFTING",
  "READY_FOR_REVIEW",
  "REVISION_REQUESTED",
  "APPROVED",
  "SCHEDULED",
  "PUBLISHED",
  "FAILED",
  "ARCHIVED",
]);
export type ApprovalStatus = z.infer<typeof ApprovalStatusSchema>;

/** The only status value from which the Publisher is allowed to proceed. */
export const PUBLISHABLE_STATUS: ApprovalStatus = "APPROVED";

/**
 * One row of the approval sheet (Google Sheets or local JSON mock).
 * Column order here matches docs/approval-workflow.md exactly.
 */
export const ApprovalRowSchema = z.object({
  content_id: z.string(),
  campaign_week: z.string(),
  platform: PlatformSchema,
  format: z.string(),
  content_pillar: z.string(),
  niche: z.string(),
  title: z.string(),
  hook: z.string(),
  script_or_body: z.string(),
  caption: z.string(),
  hashtags: z.string(),
  cta: z.string(),
  design_brief: z.string(),
  asset_preview_url: z.string(),
  scheduled_time: z.string(),
  status: ApprovalStatusSchema,
  reviewer_notes: z.string().default(""),
  approved_by: z.string().default(""),
  approved_at: z.string().default(""),
  published_url: z.string().default(""),
  platform_post_id: z.string().default(""),
  error_message: z.string().default(""),
  created_at: z.string(),
  updated_at: z.string(),
});
export type ApprovalRow = z.infer<typeof ApprovalRowSchema>;

export const APPROVAL_SHEET_COLUMNS: (keyof ApprovalRow)[] = [
  "content_id",
  "campaign_week",
  "platform",
  "format",
  "content_pillar",
  "niche",
  "title",
  "hook",
  "script_or_body",
  "caption",
  "hashtags",
  "cta",
  "design_brief",
  "asset_preview_url",
  "scheduled_time",
  "status",
  "reviewer_notes",
  "approved_by",
  "approved_at",
  "published_url",
  "platform_post_id",
  "error_message",
  "created_at",
  "updated_at",
];
