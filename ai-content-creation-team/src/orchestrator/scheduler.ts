import cron from "node-cron";
import { runOnce } from "./manager.js";
import { childLogger } from "../utils/logger.js";

const log = childLogger("scheduler");

/**
 * Default schedule: research + draft every Monday 08:00, publish-approved
 * check every 2 hours, analytics + weekly report every Sunday 20:00.
 * Adjust these cron expressions to fit your posting cadence.
 */
export function startScheduler(): void {
  log.info("Starting cron scheduler (Ctrl+C to stop)");

  cron.schedule("0 8 * * 1", async () => {
    log.info("Cron: weekly research + draft trigger");
    try {
      await runOnce();
    } catch (err) {
      log.error({ err }, "Cron run:once failed");
    }
  });

  cron.schedule("0 */2 * * *", async () => {
    log.info("Cron: publish-approved check");
    try {
      const { publishApprovedContent } = await import("../services/publishing.service.js");
      await publishApprovedContent();
    } catch (err) {
      log.error({ err }, "Cron publish-approved failed");
    }
  });

  cron.schedule("0 20 * * 0", async () => {
    log.info("Cron: weekly analytics + report");
    try {
      const { generateWeeklyReport } = await import("../services/learningLoop.service.js");
      await generateWeeklyReport();
    } catch (err) {
      log.error({ err }, "Cron weekly report failed");
    }
  });
}
