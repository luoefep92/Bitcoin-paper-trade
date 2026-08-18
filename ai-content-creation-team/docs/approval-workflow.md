# Approval Workflow

Google Sheets is the default human-in-the-loop approval interface (Google Docs is optionally used for
long-form YouTube script drafts via `docsClient.ts`). This document defines the sheet's schema and the
status lifecycle every piece of content moves through.

## Sheet schema

Tab name: **`Approvals`**. Header row (row 1), left to right:

| Column | Meaning |
|---|---|
| `content_id` | Unique ID for this row (one row = one piece of content for one platform) |
| `campaign_week` | ISO week label, e.g. `2026-W08` |
| `platform` | One of the 7 supported platforms |
| `format` | `short_video`, `long_video`, `carousel`, `text_post`, `thread` |
| `content_pillar` | Which content pillar this idea belongs to |
| `niche` | The current niche name |
| `title` | Title / working headline |
| `hook` | The selected hook |
| `script_or_body` | Full script (video), slide breakdown (carousel), or joined thread (X) |
| `caption` | Platform caption/post text |
| `hashtags` | Space-separated hashtags |
| `cta` | Call to action |
| `design_brief` | Short design direction summary |
| `asset_preview_url` | Link/path to the generated design asset preview |
| `scheduled_time` | When this should publish (optional, ISO 8601) |
| `status` | See status lifecycle below — **this is the approval gate** |
| `reviewer_notes` | Free-text notes from the human reviewer |
| `approved_by` | Reviewer identity |
| `approved_at` | When it was approved |
| `published_url` | Filled in by the Publisher after a successful publish |
| `platform_post_id` | Filled in by the Publisher after a successful publish |
| `error_message` | Filled in by the Publisher if publishing fails |
| `created_at` | Row creation timestamp |
| `updated_at` | Last-modified timestamp |

This exact column order is defined in `src/types/approval.ts` (`APPROVAL_SHEET_COLUMNS`) and used by both
the real `sheetsClient.ts` and the local JSON mock store, so the two are interchangeable.

## Status lifecycle

```
IDEA → DRAFTING → READY_FOR_REVIEW ⇄ REVISION_REQUESTED
                         │
                         ▼
                     APPROVED → SCHEDULED → PUBLISHED
                         │                      
                         ▼                      
                      FAILED  ──▶ (back to APPROVED or REVISION_REQUESTED)

Any non-terminal status → ARCHIVED
```

| Status | Meaning |
|---|---|
| `IDEA` | A content idea exists but hasn't been drafted yet |
| `DRAFTING` | Agents are actively generating the draft |
| `READY_FOR_REVIEW` | Draft + design are complete and waiting on a human |
| `REVISION_REQUESTED` | A human asked for changes — goes back to drafting |
| `APPROVED` | **A human has approved this exact row for publishing** |
| `SCHEDULED` | Approved and queued for a specific `scheduled_time` |
| `PUBLISHED` | Successfully published — `published_url`/`platform_post_id` are set |
| `FAILED` | Publish attempt failed — `error_message` is set |
| `ARCHIVED` | Terminal — excluded from active pipelines |

The full allow-list of legal transitions lives in `src/orchestrator/stateMachine.ts`.

## The rule

> **Never publish content unless the approval status is exactly `APPROVED`.**

This is enforced in three independent places (see `docs/architecture.md#the-approval-gate`), so there is
no code path — mock or real — that can publish a row a human hasn't approved.

## Day-to-day flow

1. `pnpm draft` writes new rows as `READY_FOR_REVIEW`.
2. A human opens the sheet, reviews `hook`, `script_or_body`, `caption`, `design_brief`, and
   `asset_preview_url`.
3. The human optionally writes feedback in `reviewer_notes`.
4. The human sets `status` to either:
   - `REVISION_REQUESTED` — the Manager routes it back to the relevant agents on the next `pnpm draft` run
     for that content_id, or
   - `APPROVED` — it becomes eligible for publishing.
5. `pnpm publish:approved` (or the cron scheduler) publishes every `APPROVED` row and writes back
   `PUBLISHED` (+ URL/post ID) or `FAILED` (+ error message).
6. `pnpm analytics:sync` and `pnpm report:weekly` close the loop with performance data.

## Mock approval mode

If `GOOGLE_APPROVAL_SHEET_ID` (or Google credentials) are not configured, `getApprovalService()`
transparently falls back to a local JSON file at `data/mock/approval-sheet.local.json` with the exact same
schema and status lifecycle. `pnpm run:mock` additionally calls `simulateHumanApproval()` to mark a sample
of rows `APPROVED` so the full lifecycle — including publish, analytics, and reporting — can be
demonstrated without any manual step. `simulateHumanApproval()` is a no-op against a real Google Sheet by
design: real approval must come from an actual human reviewer.

CLI commands: `pnpm approval:sync` reports the current state of the approval store; `pnpm publish:approved`
performs the actual publish pass.
