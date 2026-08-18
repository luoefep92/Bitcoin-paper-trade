import type Database from "better-sqlite3";
import { SCHEMA_SQL } from "./schema.js";

/** Idempotent schema creation — safe to call on every startup. */
export function runMigrations(db: Database.Database): void {
  db.exec(SCHEMA_SQL);
}
