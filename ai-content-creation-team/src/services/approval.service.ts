import { getSheetsClient } from "../adapters/google/sheetsClient.js";
import { LOCAL_APPROVAL_FILE } from "../config/constants.js";
import { readJson, writeJson } from "../utils/files.js";
import { childLogger } from "../utils/logger.js";
import { nowIso } from "../utils/dates.js";
import { PUBLISHABLE_STATUS, type ApprovalRow, type ApprovalStatus } from "../types/approval.js";

const log = childLogger("approval.service");

export interface ApprovalService {
  isMock: boolean;
  /** Writes new draft rows (idempotent — skips rows whose content_id already exists). */
  syncDrafts(rows: ApprovalRow[]): Promise<void>;
  listRows(): Promise<ApprovalRow[]>;
  getRowsByStatus(status: ApprovalStatus): Promise<ApprovalRow[]>;
  getApprovedRows(): Promise<ApprovalRow[]>;
  updateRow(contentId: string, patch: Partial<ApprovalRow>): Promise<void>;
  /** Mock-mode convenience: marks a sample of READY_FOR_REVIEW rows APPROVED, simulating a human reviewer. */
  simulateHumanApproval(sampleSize?: number): Promise<string[]>;
}

async function readLocalRows(): Promise<ApprovalRow[]> {
  return readJson<ApprovalRow[]>(LOCAL_APPROVAL_FILE, []);
}

async function writeLocalRows(rows: ApprovalRow[]): Promise<void> {
  await writeJson(LOCAL_APPROVAL_FILE, rows);
}

function buildLocalApprovalService(): ApprovalService {
  return {
    isMock: true,

    async syncDrafts(newRows: ApprovalRow[]) {
      const existing = await readLocalRows();
      const existingIds = new Set(existing.map((r) => r.content_id));
      const toAdd = newRows.filter((r) => !existingIds.has(r.content_id));
      await writeLocalRows([...existing, ...toAdd]);
      log.info({ added: toAdd.length, skipped: newRows.length - toAdd.length }, "Synced drafts to local approval store");
    },

    async listRows() {
      return readLocalRows();
    },

    async getRowsByStatus(status: ApprovalStatus) {
      return (await readLocalRows()).filter((r) => r.status === status);
    },

    async getApprovedRows() {
      return (await readLocalRows()).filter((r) => r.status === PUBLISHABLE_STATUS);
    },

    async updateRow(contentId: string, patch: Partial<ApprovalRow>) {
      const rows = await readLocalRows();
      const idx = rows.findIndex((r) => r.content_id === contentId);
      if (idx === -1) {
        log.warn({ contentId }, "Could not find local approval row to update");
        return;
      }
      rows[idx] = { ...rows[idx], ...patch, updated_at: nowIso() } as ApprovalRow;
      await writeLocalRows(rows);
    },

    async simulateHumanApproval(sampleSize = 3) {
      const rows = await readLocalRows();
      const candidates = rows.filter((r) => r.status === "READY_FOR_REVIEW").slice(0, sampleSize);
      for (const row of candidates) {
        row.status = "APPROVED";
        row.approved_by = "mock-reviewer@local";
        row.approved_at = nowIso();
        row.updated_at = nowIso();
      }
      await writeLocalRows(rows);
      log.info({ approved: candidates.length }, "Simulated human approval for sample rows");
      return candidates.map((r) => r.content_id);
    },
  };
}

function buildSheetsApprovalService(): ApprovalService {
  const sheets = getSheetsClient();
  if (!sheets) throw new Error("Sheets client unavailable — buildSheetsApprovalService called without credentials");

  return {
    isMock: false,

    async syncDrafts(newRows: ApprovalRow[]) {
      await sheets.ensureHeader();
      const existing = await sheets.readRows();
      const existingIds = new Set(existing.map((r) => r.content_id));
      const toAdd = newRows.filter((r) => !existingIds.has(r.content_id));
      await sheets.appendRows(toAdd);
      log.info({ added: toAdd.length, skipped: newRows.length - toAdd.length }, "Synced drafts to Google Sheet");
    },

    async listRows() {
      return sheets.readRows();
    },

    async getRowsByStatus(status: ApprovalStatus) {
      return (await sheets.readRows()).filter((r) => r.status === status);
    },

    async getApprovedRows() {
      return (await sheets.readRows()).filter((r) => r.status === PUBLISHABLE_STATUS);
    },

    async updateRow(contentId: string, patch: Partial<ApprovalRow>) {
      await sheets.updateRow(contentId, { ...patch, updated_at: nowIso() });
    },

    async simulateHumanApproval() {
      // Not applicable against a real Google Sheet — approval must come from an actual human reviewer.
      log.warn("simulateHumanApproval is a no-op when using the real Google Sheets client");
      return [];
    },
  };
}

/** Resolves to the Google Sheets-backed service when configured, otherwise the local JSON mock store. */
export function getApprovalService(): ApprovalService {
  const sheets = getSheetsClient();
  if (sheets) {
    log.debug("Using Google Sheets approval service");
    return buildSheetsApprovalService();
  }
  log.debug("Using local JSON mock approval service");
  return buildLocalApprovalService();
}
