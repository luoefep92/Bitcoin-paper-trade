# Agent Contracts

Every agent implements a narrow input/output contract defined in `src/types/agents.ts`. This keeps agents
composable and independently testable — each one is a pure-ish async function over typed data, with all
I/O (AI calls, search, image generation, publishing) going through an adapter interface rather than being
hardcoded.

## Shared shape

```ts
interface AgentModule<I, O> {
  role: AgentRole; // "researcher" | "hook_writer" | "script_writer" | "designer" | "analyst" | "manager" | "publisher"
  run(input: I): Promise<O>;
}
```

## Researcher — `src/agents/researcher.agent.ts`

- **Input** (`ResearcherInput`): audience, language, platforms, monetization priority, optional existing
  analytics.
- **Output** (`ResearcherOutput`): `{ trendBrief: TrendBrief }`.
- **Behavior**: runs a handful of research queries through the configured search adapter, feeds the
  results into the AI adapter with `src/prompts/researcher.prompt.ts`, and validates the response against
  `TrendBriefSchema`. Falls back to the default niche (`AI-powered glow-up for students and young
  creators`) when research is inconclusive — see `config/constants.ts`.

## Hook Writer — `src/agents/hookWriter.agent.ts`

- **Input** (`HookWriterInput`): trend brief, content idea, platform, desired emotion.
- **Output** (`HookWriterOutput`): `{ hookSet: HookSet }` — exactly 10 hooks, a best-hook pick with
  rationale, and platform variants.
- **Guardrails** (enforced via the prompt, `src/prompts/hookWriter.prompt.ts`): no fake claims, no
  fabricated numbers, no manipulative health/finance/safety advice, native to the platform's voice.

## Script Writer — `src/agents/scriptWriter.agent.ts`

- **Input** (`ScriptWriterInput`): idea, hook set, platform, trend brief.
- **Output** (`ScriptWriterOutput`): `{ draft: PlatformContentDraft }` — script/carousel slides/thread
  tweets/chapters depending on format, plus caption, hashtags, CTA, and optional pinned comment /
  monetization CTA.
- **Style rules** (from the prompt): English only, punchy, youth-forward but not cringe, no corporate
  filler, no fake urgency, no fake social proof.

## Designer — `src/agents/designer.agent.ts`

- **Input** (`DesignerInput`): the platform draft + the source content idea.
- **Output** (`DesignerOutput`): `{ designBrief: DesignBrief, generatedAssets: GeneratedAsset[] }`.
- **Behavior**: builds a `DesignBrief` (palette, typography, layout, motion, asset prompts, and one of
  carousel layout / thumbnail brief / video overlay direction) via the AI adapter, then generates one
  asset per `AssetPrompt` via the image adapter.
- The prompt (`src/prompts/designer.prompt.ts`) explicitly instructs: *"Use vibes.so as an aesthetic
  reference: modern, vibey, youth-forward, clean, bold, energetic, high-contrast, internet-native, premium
  but playful."*

## Analyst — `src/agents/analyst.agent.ts`

Two entry points, both role `"analyst"`:

- **`analystScoreAgent`** — `AnalystScoreInput` (draft + design brief) → `AnalystScoreOutput`
  (`ContentScore`: hook strength, platform fit, clarity, shareability, saveability, comment potential,
  monetization potential, brand fit, visual potential, overall).
- **`analystReportAgent`** — `AnalystReportInput` (approved/published rows) → `AnalystReportOutput`
  (`PerformanceReport[]` from the analytics adapter + `LearningInsight[]` from the AI adapter).

## Manager — `src/agents/manager.agent.ts` (agent) + `src/orchestrator/manager.ts` (orchestration)

- `managerAgent.filterPublishable(rows)` — hard rule: only rows with `status === "APPROVED"` pass through.
- `managerAgent.turnInsightsIntoDecisions(insights)` — maps `LearningInsight[]` to `OptimizationDecision[]`.
- `managerAgent.summarizeWeeklyPlan(context)` — optional AI-generated narrative summary.
- The orchestrator (`src/orchestrator/manager.ts`) sequences all other agents/services and exposes one
  function per CLI command (`runResearch`, `runPlanWeek`, `runDraft`, `runPublishApproved`,
  `runAnalyticsSync`, `runWeeklyReport`, `runOnce`, `runMockPipeline`).
- **Hard rule** (enforced in the prompt and in code): *"Never publish without human approval."*

## Publisher — `src/agents/publisher.agent.ts`

- **Input** (`PublisherInput`): `{ row: ApprovalRow }`.
- **Output** (`PublisherOutput`): `{ result: PublishResult }`.
- **Hard rule**: if `row.status !== "APPROVED"`, refuse immediately and return a failed `PublishResult` —
  no platform adapter is ever called. The same check is repeated inside every platform adapter via
  `assertApproved()` in `adapters/platforms/platformPublisher.ts`.

## Validation

All AI-generated JSON is validated against the corresponding Zod schema in `src/types/` via
`parseJsonAgainstSchema()` (`src/utils/validation.ts`) before it's used anywhere downstream — a malformed
model response throws rather than silently propagating bad data.
