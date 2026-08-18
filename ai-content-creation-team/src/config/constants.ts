export const DEFAULT_AUDIENCE = "Gen Z / Gen Alpha";
export const DEFAULT_LANGUAGE = "en" as const;

export const DEFAULT_NICHE_NAME = "AI-powered glow-up for students and young creators";

export const DEFAULT_NICHE_DESCRIPTION =
  "Covers AI tools, productivity hacks, creator workflows, digital income, study systems, " +
  "internet culture, and aesthetic tech — used as the fallback niche whenever research " +
  "sources are unavailable (mock mode) or inconclusive.";

export const AESTHETIC_REFERENCE = "vibes.so" as const;

export const AESTHETIC_DESCRIPTOR =
  "modern, vibey, youth-forward, clean, bold, energetic, high-contrast, internet-native, " +
  "premium but playful";

export const OUTPUT_DIRS = {
  drafts: "outputs/drafts",
  assets: "outputs/assets",
  reports: "outputs/reports",
} as const;

export const MOCK_DATA_DIR = "data/mock";
export const LOCAL_APPROVAL_FILE = "data/mock/approval-sheet.local.json";

/** Minimum number of content ideas the weekly planner must produce. */
export const MIN_WEEKLY_IDEAS = 10;

export const NEVER_PUBLISH_WITHOUT_APPROVAL =
  "Never publish content unless the approval status is exactly APPROVED.";
