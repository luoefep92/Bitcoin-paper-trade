import { ALL_PLATFORMS } from "../types/platforms.js";
import { MIN_WEEKLY_IDEAS } from "../config/constants.js";
import { newId } from "../utils/ids.js";
import { isoWeekLabel } from "../utils/dates.js";
import { getDb } from "../db/sqlite.js";
import { childLogger } from "../utils/logger.js";
import type { ContentIdea, ContentPillar, TrendBrief } from "../types/content.js";

const log = childLogger("contentCalendar.service");

const ANGLE_TEMPLATES = [
  "3 tools that solve {topic} in minutes",
  "The {topic} mistake everyone makes",
  "I tried {topic} for a week — here's what happened",
  "Before vs after fixing {topic}",
  "Free vs paid: {topic} edition",
  "The fastest way to fix {topic}",
  "What nobody tells you about {topic}",
  "Rank these {topic} tools with me",
  "This is your sign to fix {topic}",
  "{topic}: a beginner's cheat sheet",
];

const EMOTIONS = ["curiosity", "relief", "FOMO", "validation", "excitement", "confidence"];

/**
 * Builds a weekly content calendar of at least MIN_WEEKLY_IDEAS ideas,
 * cycling through the trend brief's content pillars and assigning each
 * idea to a spread of target platforms.
 */
export function planWeek(trendBrief: TrendBrief, weekOf: string = isoWeekLabel()): ContentIdea[] {
  const pillars = trendBrief.niche.pillars;
  const ideas: ContentIdea[] = [];

  for (let i = 0; i < MIN_WEEKLY_IDEAS; i++) {
    const pillar: ContentPillar = pillars[i % pillars.length]!;
    const template = ANGLE_TEMPLATES[i % ANGLE_TEMPLATES.length]!;
    const angle = template.replace("{topic}", pillar.name.toLowerCase());
    const platforms = pickPlatformSpread(i);

    ideas.push({
      id: newId("idea"),
      weekOf,
      pillarId: pillar.id,
      title: `${pillar.name}: ${angle}`,
      angle,
      targetPlatforms: platforms,
      desiredEmotion: EMOTIONS[i % EMOTIONS.length]!,
      notes: `Auto-generated from pillar "${pillar.name}" (${pillar.whyItWorks})`,
    });
  }

  const db = getDb();
  const insert = db.prepare(
    "INSERT OR REPLACE INTO content_ideas (id, week_of, pillar_id, data, created_at) VALUES (?, ?, ?, ?, datetime('now'))"
  );
  const tx = db.transaction((rows: ContentIdea[]) => {
    for (const idea of rows) insert.run(idea.id, idea.weekOf, idea.pillarId, JSON.stringify(idea));
  });
  tx(ideas);

  log.info({ weekOf, count: ideas.length }, "Weekly content calendar generated");
  return ideas;
}

/** Every idea always targets all 7 platforms — content is fully cross-platform adapted downstream. */
function pickPlatformSpread(_index: number) {
  return [...ALL_PLATFORMS];
}
