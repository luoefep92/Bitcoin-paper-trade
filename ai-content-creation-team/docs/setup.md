# Setup Guide

## 1. Install Node.js 20+

Check with `node -v`. Install from [nodejs.org](https://nodejs.org) or your preferred version manager
(`nvm install 20`) if needed.

## 2. Install pnpm

```bash
corepack enable
corepack prepare pnpm@9 --activate
```

or `npm install -g pnpm`.

## 3. Clone the project

```bash
git clone <your-fork-or-repo-url>
cd ai-content-creation-team
```

## 4. Install dependencies

```bash
pnpm install
```

## 5. Copy the env template

```bash
cp .env.example .env
```

By default `MOCK_MODE=true`, so you can skip straight to step 10 and run the whole pipeline offline.

## 6. Fill in credentials (optional, for real providers)

Edit `.env` and fill in whichever provider keys you want live — see the grouped sections in
`.env.example` (AI, search, image, Google, TikTok, Meta/Instagram, YouTube, X, LinkedIn, storage). You do
not need all of them at once; each adapter falls back to mock independently when its keys are missing.

## 7. Create a Google Sheet for approvals

Create a new Google Sheet with a tab named **`Approvals`**, and set its header row (row 1) to exactly the
columns listed in `docs/approval-workflow.md`:

```
content_id, campaign_week, platform, format, content_pillar, niche, title, hook, script_or_body,
caption, hashtags, cta, design_brief, asset_preview_url, scheduled_time, status, reviewer_notes,
approved_by, approved_at, published_url, platform_post_id, error_message, created_at, updated_at
```

(`pnpm setup` / the first `pnpm draft` run will also (re)write this header for you if you're using a
service account with edit access.)

Share the sheet with your service account's email (if using `GOOGLE_SERVICE_ACCOUNT_JSON`) or make sure
your OAuth user has edit access (if using `GOOGLE_CLIENT_ID`/`GOOGLE_REFRESH_TOKEN`).

## 8. Add the Google Sheet ID to `.env`

Copy the ID out of the sheet's URL (`https://docs.google.com/spreadsheets/d/<THIS_PART>/edit`) into
`GOOGLE_APPROVAL_SHEET_ID`.

## 9. Run setup

```bash
pnpm setup
```

This validates your environment config, ensures `outputs/` and `data/` exist, and initializes the local
SQLite database.

## 10. Run the mock pipeline

```bash
pnpm run:mock
```

This runs the entire lifecycle offline — research, weekly plan, drafts for all 7 platforms, design
assets, scoring, simulated approval, mock publish, mock analytics, and a weekly report in
`outputs/reports/`. Use this to sanity-check the system before connecting any real credentials.

## 11. Run research

```bash
pnpm research
```

Prints the chosen niche and content pillars. Uses your configured `SEARCH_PROVIDER` and `AI_PROVIDER`, or
mock adapters if unset.

## 12. Plan the week

```bash
pnpm plan:week
```

Generates at least 10 content ideas for the current week from the latest trend brief.

## 13. Draft content

```bash
pnpm draft
```

Runs Hook Writer → Script Writer → Designer → Analyst for every idea × platform, and writes the results
as `READY_FOR_REVIEW` rows to your Google Sheet (or the local mock store at
`data/mock/approval-sheet.local.json` if Google isn't configured).

## 14. Review drafts in Google Sheets

Open the sheet. For each row, review `hook`, `script_or_body`, `caption`, `hashtags`, `design_brief`, and
`asset_preview_url`. Leave notes in `reviewer_notes` if changes are needed.

## 15. Mark approved rows as `APPROVED`

Set the `status` column to exactly `APPROVED` for rows you want published, or `REVISION_REQUESTED` for
rows that need rework. See `docs/approval-workflow.md` for the full status lifecycle.

## 16. Publish approved content

```bash
pnpm publish:approved
```

Publishes only rows whose `status` is exactly `APPROVED`, and writes back `PUBLISHED` (+ `published_url`,
`platform_post_id`) or `FAILED` (+ `error_message`) to the sheet.

## 17. Sync analytics

```bash
pnpm analytics:sync
```

Pulls (or mocks) performance metrics for all `PUBLISHED` rows.

## 18. Generate the weekly report

```bash
pnpm report:weekly
```

Writes `outputs/reports/<week>.md` and `.json` with top content, learning insights, and recommendations
for next week.

---

## Platform API approval notes

- **TikTok** — the Content Posting API requires app review before you can publish outside of your own
  sandboxed test accounts. Start in `SELF_ONLY` privacy mode (already the default in
  `tiktokPublisher.ts`) while your app is under review.
- **Instagram** — publishing requires an Instagram **Business or Creator** account connected to a
  **Facebook Page**, plus a Meta app with `instagram_content_publish` approved via App Review.
- **YouTube** — uploading requires OAuth consent from the channel owner (`youtube.upload` scope) and the
  channel must be in good standing.
- **X/Twitter** — posting requires an API tier with write access; as of recent API changes the free tier
  is read-only. Check your developer portal's current tier.
- **LinkedIn** — posting requires either `w_member_social` permission (personal profile posts) or access
  to the Marketing Developer Platform (organization page posts), both of which require an app review
  process.

None of these are required to run `pnpm run:mock` — they only matter once you set `MOCK_MODE=false` and
want a specific platform to actually publish.
