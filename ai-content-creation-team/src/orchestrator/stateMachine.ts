import type { ApprovalStatus } from "../types/approval.js";

/**
 * Explicit allow-list of status transitions. Anything not listed here is
 * rejected by `canTransition` — this is what keeps "never publish without
 * approval" true structurally rather than just by convention.
 */
export const ALLOWED_TRANSITIONS: Record<ApprovalStatus, ApprovalStatus[]> = {
  IDEA: ["DRAFTING", "ARCHIVED"],
  DRAFTING: ["READY_FOR_REVIEW", "ARCHIVED"],
  READY_FOR_REVIEW: ["REVISION_REQUESTED", "APPROVED", "ARCHIVED"],
  REVISION_REQUESTED: ["DRAFTING", "READY_FOR_REVIEW", "ARCHIVED"],
  APPROVED: ["SCHEDULED", "PUBLISHED", "FAILED", "REVISION_REQUESTED", "ARCHIVED"],
  SCHEDULED: ["PUBLISHED", "FAILED", "ARCHIVED"],
  PUBLISHED: ["ARCHIVED"],
  FAILED: ["APPROVED", "REVISION_REQUESTED", "ARCHIVED"],
  ARCHIVED: [],
};

export function canTransition(from: ApprovalStatus, to: ApprovalStatus): boolean {
  return ALLOWED_TRANSITIONS[from]?.includes(to) ?? false;
}

export function assertTransition(from: ApprovalStatus, to: ApprovalStatus): void {
  if (!canTransition(from, to)) {
    throw new Error(`Illegal status transition: ${from} -> ${to}`);
  }
}

/** The one rule the whole system exists to protect. */
export function isPublishable(status: ApprovalStatus): boolean {
  return status === "APPROVED";
}
