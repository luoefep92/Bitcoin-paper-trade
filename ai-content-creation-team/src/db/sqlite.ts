import Database from "better-sqlite3";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { getEnv } from "../config/env.js";
import { runMigrations } from "./migrations.js";
import { childLogger } from "../utils/logger.js";

const log = childLogger("sqlite");

let db: Database.Database | undefined;

function resolveDbPath(databaseUrl: string): string {
  // Supports "file:./data/content-team.sqlite" style URLs as well as plain paths.
  return databaseUrl.startsWith("file:") ? databaseUrl.slice("file:".length) : databaseUrl;
}

/** Returns a singleton, migrated better-sqlite3 connection. */
export function getDb(): Database.Database {
  if (db) return db;
  const env = getEnv();
  const path = resolveDbPath(env.DATABASE_URL);
  mkdirSync(dirname(path), { recursive: true });
  db = new Database(path);
  db.pragma("journal_mode = WAL");
  runMigrations(db);
  log.debug({ path }, "SQLite database ready");
  return db;
}

export function closeDb(): void {
  db?.close();
  db = undefined;
}
