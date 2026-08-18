# Architecture

## System overview

```
 ┌──────────────┐   TrendBrief   ┌──────────────┐  ContentIdea[]  ┌──────────────────┐
 │ Researcher   │───────────────▶│   Manager    │────────────────▶│ Content Calendar   │
 │  (agent)     │                │ (orchestrator│                 │   Service          │
 └──────────────┘                │   + agent)   │                 └──────────────────┘
                                  └──────┬───────┘
                                         │ ContentIdea
                                         ▼
                        ┌────────────────────────────────┐
                        │   Content Adaptation Service     │
                        │  (per target platform, per idea) │
                        └───────────────┬──────────────────┘
                                         │
                     ┌───────────────────┼───────────────────┐
                     ▼                   ▼                   ▼
             ┌───────────────┐   ┌───────────────┐   ┌───────────────┐
             │  Hook Writer  │──▶│ Script Writer │──▶│   Designer    │
             │   (agent)     │   │   (agent)     │   │   (agent)     │
             └───────────────┘   └───────┬───────┘   └───────┬───────┘
                                          │                   │
                                          ▼                   ▼
                                  ┌───────────────┐   ┌───────────────┐
                                  │   Analyst     │   │ Image Adapter │
                                  │  (pre-score)  │   │ (mock/real)   │
                                  └───────┬───────┘   └───────────────┘
                                          │
                                          ▼
                              ┌────────────────────────┐
                              │   Approval Service       │
                              │ (Google Sheets or local  │
                              │  JSON mock)               │
                              └───────────┬──────────────┘
                                          │  status = READY_FOR_REVIEW
                                          ▼
                              ┌────────────────────────┐
                              │        HUMAN             │◀── reviews hook, script,
                              │  (reviews in Sheets)      │    caption, design brief,
                              └───────────┬──────────────┘    asset preview
                                          │  status = APPROVED
                                          ▼
                              ┌────────────────────────┐
                              │      Publisher agent      │──▶ Platform adapters
                              │ (re-checks status ==      │    (TikTok, IG, YouTube,
                              │  APPROVED before calling   │    X, LinkedIn)
                              │  any platform adapter)     │
                              └───────────┬──────────────┘
                                          │ PublishResult
                                          ▼
                              ┌────────────────────────┐
                              │   Analytics Service       │──▶ Analytics adapters
                              │  (Analyst agent)           │    (mock/real per platform)
                              └───────────┬──────────────┘
                                          │ PerformanceReport[] + LearningInsight[]
                                          ▼
                              ┌────────────────────────┐
                              │   Learning Loop Service   │──▶ outputs/reports/*.md
                              │  (Manager agent turns      │    + WeeklyReport in SQLite
                              │  insights into decisions)  │
                              └────────────────────────┘
                                          │
                                          └──────────────▶ feeds back into next
                                                            Researcher run
```

## Agent pipeline

The orchestration entry point is `src/orchestrator/manager.ts`. Each CLI command maps to one function
there:

- `runResearch` → `services/nicheDiscovery.service.ts` → `agents/researcher.agent.ts`
- `runPlanWeek` → `services/contentCalendar.service.ts` (pure function over a `TrendBrief`)
- `runDraft` → `orchestrator/pipeline.ts::runDraftPipeline`, which for every idea × platform runs:
  `hookWriter.agent` → `scriptWriter.agent` → `designer.agent` → `analyst.agent` (scoring) → builds an
  `ApprovalRow` → `services/approval.service.ts::syncDrafts`
- `runPublishApproved` → `services/publishing.service.ts`, which reads only `APPROVED` rows and calls
  `agents/publisher.agent.ts`
- `runAnalyticsSync` → `services/analytics.service.ts` → `agents/analyst.agent.ts` (reporting)
- `runWeeklyReport` → `services/learningLoop.service.ts`, which also calls `agents/manager.agent.ts` to
  turn insights into `OptimizationDecision[]`
- `runOnce` / `runMockPipeline` chain all of the above into one lifecycle run

## State machine

`src/orchestrator/stateMachine.ts` defines an explicit allow-list of status transitions
(`ALLOWED_TRANSITIONS`). This is intentionally stricter than "just check the string" — it means illegal
jumps (e.g. `IDEA` straight to `APPROVED`, skipping human review) throw if anything ever calls
`assertTransition`. `isPublishable(status)` is the single predicate every publish path uses.

## The approval gate

"Never publish unless status is exactly `APPROVED`" is enforced at three independent layers so there is no
code path that can skip it:

1. **`services/publishing.service.ts`** only fetches rows via `approval.getApprovedRows()`, which filters
   on `status === "APPROVED"`.
2. **`agents/publisher.agent.ts`** re-checks `row.status !== PUBLISHABLE_STATUS` before calling any
   platform adapter, and returns a failed `PublishResult` if it isn't.
3. **Every platform adapter** (`tiktokPublisher.ts`, `instagramPublisher.ts`, etc.) calls
   `assertApproved(row)` from `adapters/platforms/platformPublisher.ts` as its first line — even the mock
   publisher does this, so tests exercise the real safety rule, not a stubbed-out one.

## Adapter pattern

Every external dependency (AI, search, image generation, Google Sheets/Docs/Drive, each platform's
publishing API, analytics) is defined as a small interface (e.g. `AiAdapter`, `SearchAdapter`,
`ImageAdapter`, `PlatformPublisherAdapter`) with a `*Client.ts` factory function that resolves to either
the real implementation or the mock implementation based on `MOCK_MODE` and whether the relevant
credentials are present. Agents and services depend only on the interface, never on a concrete adapter, so:

- Swapping providers (e.g. OpenAI → Anthropic) is a one-line env change.
- Tests can run fully offline without mocking framework internals.
- Adding a new provider means implementing one new file against an existing interface.

## Publishing safety

Beyond the approval gate above, `Publisher` writes back either `PUBLISHED` (with `published_url` and
`platform_post_id`) or `FAILED` (with `error_message`) to the approval store — content never silently
disappears, and a failed publish is visible to the human reviewer in the same sheet they approved it in.

## Analytics feedback loop

`Analyst` collects (or mocks) `PerformanceMetric`s for every `PUBLISHED` row, summarizes them into
`PerformanceReport`s, and derives `LearningInsight`s. `Manager` (`agents/manager.agent.ts`) turns those
insights into `OptimizationDecision`s, which are written into the weekly report's
`nextWeekRecommendations`. There's no automatic prompt-mutation loop in this scaffold — recommendations
are surfaced for a human (or a future automation) to fold into the next `Researcher` run's context.

## Mock vs. production mode

`MOCK_MODE=true` (the default) forces every adapter to its mock implementation regardless of which keys
are set — this is what makes `pnpm run:mock` work with zero configuration. With `MOCK_MODE=false`, each
adapter independently checks whether it has enough configuration to go live (e.g. `AI_PROVIDER=openai` +
`OPENAI_API_KEY` set) and falls back to mock with a logged warning if not — so a partially-configured
`.env` degrades gracefully instead of crashing.
