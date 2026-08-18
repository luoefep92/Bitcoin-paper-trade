#!/usr/bin/env node
import { getEnv } from "./config/env.js";
import { childLogger } from "./utils/logger.js";
import { ensureDir } from "./utils/files.js";
import { OUTPUT_DIRS, MOCK_DATA_DIR } from "./config/constants.js";
import {
  runResearch,
  runPlanWeek,
  runDraft,
  runApprovalSync,
  runPublishApproved,
  runAnalyticsSync,
  runWeeklyReport,
  runOnce,
  runMockPipeline,
} from "./orchestrator/manager.js";
import { startScheduler } from "./orchestrator/scheduler.js";

const log = childLogger("cli");

async function ensureOutputDirs(): Promise<void> {
  await Promise.all([
    ensureDir(OUTPUT_DIRS.drafts),
    ensureDir(OUTPUT_DIRS.assets),
    ensureDir(OUTPUT_DIRS.reports),
    ensureDir(MOCK_DATA_DIR),
  ]);
}

async function main() {
  const command = process.argv[2];
  const env = getEnv();
  await ensureOutputDirs();

  log.info({ command, mockMode: env.MOCK_MODE, aiProvider: env.AI_PROVIDER }, "AI Content Creation Team CLI");

  switch (command) {
    case "setup": {
      log.info("Setup check: environment loaded, output directories ensured, SQLite ready.");
      const { getDb } = await import("./db/sqlite.js");
      getDb();
      log.info("Setup complete. Run `pnpm run:mock` to try the full pipeline offline.");
      break;
    }

    case "research": {
      const brief = await runResearch();
      console.log(`\nNiche selected: ${brief.niche.niche}`);
      console.log(`Pillars: ${brief.niche.pillars.map((p) => p.name).join(", ")}\n`);
      break;
    }

    case "plan-week": {
      const ideas = await runPlanWeek();
      console.log(`\nGenerated ${ideas.length} content ideas for this week.\n`);
      ideas.forEach((i, idx) => console.log(`${idx + 1}. ${i.title}`));
      break;
    }

    case "draft": {
      const rows = await runDraft();
      console.log(`\nDrafted ${rows.length} platform-native content rows and synced to the approval store.\n`);
      break;
    }

    case "approval-sync": {
      const rows = await runApprovalSync();
      console.log(`\n${rows.length} total rows in the approval store.\n`);
      break;
    }

    case "publish-approved": {
      const results = await runPublishApproved();
      const succeeded = results.filter((r) => r.success).length;
      console.log(`\nPublish run: ${succeeded}/${results.length} succeeded.\n`);
      break;
    }

    case "analytics-sync": {
      const { reports } = await runAnalyticsSync();
      console.log(`\nSynced metrics for ${reports.length} published items.\n`);
      break;
    }

    case "report-weekly": {
      const report = await runWeeklyReport();
      console.log(`\nWeekly report written to outputs/reports/${report.weekOf}.md\n`);
      break;
    }

    case "run-once": {
      const result = await runOnce();
      console.log(`\nFull pipeline run complete. Drafted ${result.draftRows.length} rows.\n`);
      break;
    }

    case "run-mock": {
      const result = await runMockPipeline();
      console.log("\n=== Mock end-to-end pipeline complete ===");
      console.log(`Niche: ${result.trendBrief.niche.niche}`);
      console.log(`Ideas: ${result.ideas.length}`);
      console.log(`Draft rows: ${result.draftRows.length}`);
      console.log(`Simulated approvals: ${result.approvedIds.length}`);
      console.log(`Publish results: ${result.publishResults.length} (${result.publishResults.filter((r) => r.success).length} succeeded)`);
      console.log(`Weekly report: outputs/reports/${result.report.weekOf}.md\n`);
      break;
    }

    case "run-cron": {
      startScheduler();
      // Keep the process alive.
      await new Promise(() => {});
      break;
    }

    default: {
      console.log(
        [
          "Usage: tsx src/cli.ts <command>",
          "",
          "Commands:",
          "  setup             Validate env, ensure directories, init SQLite",
          "  research          Generate trend brief + niche recommendation",
          "  plan-week         Generate weekly content calendar",
          "  draft             Draft content and write to approval store",
          "  approval-sync     Report current approval store state",
          "  publish-approved  Publish only rows with status APPROVED",
          "  analytics-sync    Pull or mock performance metrics",
          "  report-weekly     Generate weekly performance report",
          "  run-once          Run the full pipeline once",
          "  run-mock          Run the full pipeline in mock mode end-to-end",
          "  run-cron          Start the cron scheduler",
        ].join("\n")
      );
      break;
    }
  }
}

main().catch((err) => {
  log.error({ err }, "CLI command failed");
  process.exitCode = 1;
});
