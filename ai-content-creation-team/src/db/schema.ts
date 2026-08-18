/** Raw SQL schema for the local SQLite store (better-sqlite3). */
export const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS trend_briefs (
  id TEXT PRIMARY KEY,
  generated_at TEXT NOT NULL,
  data TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS content_ideas (
  id TEXT PRIMARY KEY,
  week_of TEXT NOT NULL,
  pillar_id TEXT NOT NULL,
  data TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS content_drafts (
  content_id TEXT NOT NULL,
  platform TEXT NOT NULL,
  data TEXT NOT NULL,
  created_at TEXT NOT NULL,
  PRIMARY KEY (content_id, platform)
);

CREATE TABLE IF NOT EXISTS design_briefs (
  content_id TEXT NOT NULL,
  platform TEXT NOT NULL,
  data TEXT NOT NULL,
  created_at TEXT NOT NULL,
  PRIMARY KEY (content_id, platform)
);

CREATE TABLE IF NOT EXISTS content_scores (
  content_id TEXT NOT NULL,
  platform TEXT NOT NULL,
  data TEXT NOT NULL,
  created_at TEXT NOT NULL,
  PRIMARY KEY (content_id, platform)
);

CREATE TABLE IF NOT EXISTS approval_rows (
  content_id TEXT NOT NULL,
  platform TEXT NOT NULL,
  data TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  PRIMARY KEY (content_id, platform)
);

CREATE TABLE IF NOT EXISTS publish_results (
  content_id TEXT NOT NULL,
  platform TEXT NOT NULL,
  data TEXT NOT NULL,
  published_at TEXT NOT NULL,
  PRIMARY KEY (content_id, platform)
);

CREATE TABLE IF NOT EXISTS performance_metrics (
  content_id TEXT NOT NULL,
  platform TEXT NOT NULL,
  collected_at TEXT NOT NULL,
  data TEXT NOT NULL,
  PRIMARY KEY (content_id, platform, collected_at)
);

CREATE TABLE IF NOT EXISTS weekly_reports (
  week_of TEXT PRIMARY KEY,
  data TEXT NOT NULL,
  generated_at TEXT NOT NULL
);
`;
