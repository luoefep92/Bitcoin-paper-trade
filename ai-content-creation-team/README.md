# AI Content Creation Team

A fully automated, 7-agent AI content team — Researcher, Hook Writer, Script Writer, Designer, Analyst,
Manager, and Publisher — that researches a niche, plans a weekly content calendar, drafts platform-native
copy and design directions, scores it, pushes it to Google Sheets for human approval, and publishes
approved content to TikTok, Instagram (Reels + Carousels), YouTube (Shorts + long-form), X/Twitter, and
LinkedIn. It targets a Gen Z / Gen Alpha, English-language audience with a bold, vibey visual identity
inspired by [vibes.so](https://vibes.so).

The whole pipeline runs **end-to-end offline** in mock mode — no API keys required — and upgrades
adapter-by-adapter to real providers as you add credentials.

## What this project does

1. **Researcher** finds high-engagement, monetizable content opportunities across all 7 platforms and
   picks a niche + content pillars.
2. **Manager** turns that research into a weekly calendar of ≥10 content ideas.
3. **Hook Writer** and **Script Writer** adapt every idea into platform-native drafts (script, caption,
   hashtags, CTA, carousel slides, thread tweets, YouTube chapters, etc).
4. **Designer** produces a vibes.so-inspired design brief and generates (or mocks) image assets.
5. **Analyst** scores every draft (hook strength, platform fit, monetization potential, etc).
6. Drafts are written to **Google Sheets** (or a local JSON file in mock mode) as `READY_FOR_REVIEW`.
7. **A human reviews and marks rows `APPROVED`** — publishing never happens without this.
8. **Publisher** publishes only `APPROVED` rows to the right platform API.
9. **Analyst** collects (or mocks) performance metrics after publishing.
10. **Manager** turns those metrics into learning insights that improve the next week's content.

See `docs/architecture.md` for the full system diagram and `docs/approval-workflow.md` for the human
review process.

## The 7-agent team

| Agent | File | Responsibility |
|---|---|---|
| Researcher | `src/agents/researcher.agent.ts` | Finds trends, picks a niche, defines content pillars |
| Hook Writer | `src/agents/hookWriter.agent.ts` | Writes 10 platform-native hooks per idea |
| Script Writer | `src/agents/scriptWriter.agent.ts` | Writes the full script/caption/hashtags/CTA draft |
| Designer | `src/agents/designer.agent.ts` | Produces the design brief and generates image assets |
| Analyst | `src/agents/analyst.agent.ts` | Pre-publish scoring + post-publish performance analysis |
| Manager | `src/agents/manager.agent.ts` + `src/orchestrator/manager.ts` | Orchestrates the team, owns the calendar, enforces the approval gate |
| Publisher | `src/agents/publisher.agent.ts` | Publishes only `APPROVED` rows to each platform API |

Every agent has a typed input/output contract in `src/types/agents.ts` and a JSON-schema prompt in
`src/prompts/`.

## Quickstart (mock mode, zero credentials)

```bash
pnpm install
cp .env.example .env      # MOCK_MODE=true by default — no keys needed
pnpm setup
pnpm run:mock
```

`pnpm run:mock` runs the entire lifecycle offline: research → weekly plan → draft (all 7 platforms) →
design assets (local SVG placeholders) → scoring → simulated human approval → mock publish → mock
analytics → a weekly report written to `outputs/reports/`.

## Mock mode

Every external dependency has a mock adapter, and `MOCK_MODE=true` (the default) forces all of them on
regardless of which keys are set:

| Capability | Mock behavior |
|---|---|
| AI text generation | Deterministic, schema-shaped JSON fabricated from the request context — no network call |
| Web search | Curated static result set |
| Image generation | Real SVG files written to `outputs/assets/`, styled with the brand palette |
| Google Sheets/Docs/Drive | Local JSON file at `data/mock/approval-sheet.local.json` |
| Platform publishing | Simulated publish that still enforces the `APPROVED`-only gate |
| Analytics | Deterministic, plausible engagement numbers |

This means you can develop, demo, and test the entire system before connecting a single real API.

## Connecting real APIs

Set `MOCK_MODE=false` and fill in credentials in `.env` (copied from `.env.example`) for whichever
services you want live. Each adapter independently checks its own required keys and falls back to mock
if they're missing, so you can go live one integration at a time — e.g. real AI + real Google Sheets, but
still-mock publishing, is a perfectly valid configuration.

- **AI**: set `AI_PROVIDER` to `openai`, `anthropic`, or `gemini` and the matching API key.
- **Search**: set `SEARCH_PROVIDER` to `tavily`, `serpapi`, or `brave` and the matching API key.
- **Images**: set `IMAGE_PROVIDER` to `openai`, `replicate`, or `stability` and the matching API key.
- **Google**: either a service-account JSON (`GOOGLE_SERVICE_ACCOUNT_JSON`) or an OAuth client + refresh
  token. See `docs/setup.md`.
- **Platforms**: TikTok, Meta (Instagram), YouTube, X, LinkedIn each need their own app credentials — see
  `docs/platform-requirements.md` for the approval processes each platform requires.

## Google Sheets approval workflow

Drafts are written to a Google Sheet (or the local JSON mock) with columns matching
`docs/approval-workflow.md`. A human reviews `hook`, `script_or_body`, `caption`, `design_brief`, and
`asset_preview_url`, optionally leaves `reviewer_notes`, and sets `status` to `APPROVED` or
`REVISION_REQUESTED`. `pnpm publish:approved` then publishes only rows whose `status` is exactly
`APPROVED` — this is enforced in three places: the Manager, the Publisher agent, and every individual
platform adapter.

## Platform publishing requirements

Publishing APIs require their own app review/approval before they'll post on your behalf:

- **TikTok** Content Posting API needs app review for public posting.
- **Instagram** requires a Business/Creator account connected to a Facebook Page + Meta App Review.
- **YouTube** requires OAuth consent from the channel owner.
- **X** requires an API tier with write access (the free tier is read-only).
- **LinkedIn** requires `w_member_social` (personal) or Marketing Developer Platform access (organization).

See `docs/platform-requirements.md` for details and `docs/setup.md` for the full one-time setup checklist.

## Folder structure

```
ai-content-creation-team/
  docs/                   Architecture, setup, workflow, style, monetization docs
  data/mock/              Sample fixtures + local mock approval store
  outputs/                drafts/, assets/, reports/ generated at runtime
  src/
    config/               env, constants, platform rules, style guide
    db/                   SQLite schema + migrations
    types/                Zod schemas / TS types shared across the app
    orchestrator/         Manager orchestration, pipeline, state machine, cron scheduler
    agents/                The 7 agent modules
    adapters/              ai/, search/, image/, google/, platforms/, analytics/ — each with a mock + real implementation
    services/              Business logic: niche discovery, calendar, adaptation, approval, assets, publishing, analytics, learning loop
    prompts/               JSON-schema prompt builders per agent
    utils/                 logger, ids, dates, files, validation, retry
  tests/                  Vitest suite
```

## Commands

| Command | What it does |
|---|---|
| `pnpm dev` | Run the CLI in watch mode |
| `pnpm build` | Type-check and compile to `dist/` |
| `pnpm test` | Run the Vitest suite |
| `pnpm lint` | Run ESLint |
| `pnpm setup` | Validate env, ensure output dirs, init SQLite |
| `pnpm research` | Run the Researcher agent, print the chosen niche |
| `pnpm plan:week` | Generate this week's content calendar |
| `pnpm draft` | Draft all platform content and sync to the approval store |
| `pnpm approval:sync` | Report current approval store state |
| `pnpm publish:approved` | Publish only rows with status `APPROVED` |
| `pnpm analytics:sync` | Pull or mock performance metrics |
| `pnpm report:weekly` | Generate `outputs/reports/<week>.md` |
| `pnpm run:mock` | Full pipeline, fully offline, with simulated approval |
| `pnpm run:once` | Full pipeline once, using real approval state (no auto-approve) |
| `pnpm run:cron` | Start the cron scheduler (`src/orchestrator/scheduler.ts`) |

## Troubleshooting

- **"Missing platform credentials — falling back to mock publisher"**: expected until you fill in that
  platform's `.env` keys and set `MOCK_MODE=false`.
- **Google Sheets rows aren't updating**: confirm `GOOGLE_APPROVAL_SHEET_ID` and that the sheet has a tab
  named `Approvals` with the header row from `docs/approval-workflow.md`.
- **`better-sqlite3` fails to install/build**: it needs native build tools; on most systems `pnpm install`
  handles this automatically via prebuilt binaries — if not, install Python 3 + a C++ toolchain.
- **A platform publish call 403s**: you likely haven't completed that platform's app-review process — see
  `docs/platform-requirements.md`.

## Future improvements

- Real video rendering pipeline (currently the Designer produces still-image assets/prompts; video
  compositing is out of scope for this scaffold).
- Real per-platform analytics adapters (currently `platformAnalytics.ts` has TODOs and falls back to mock
  metrics per platform).
- A lightweight review UI beyond Google Sheets/Docs.
- Multi-account / multi-brand support.
- S3/R2 storage adapter implementation (currently a placeholder — local filesystem is the default).
