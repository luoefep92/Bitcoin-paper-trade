import { google } from "googleapis";
import { getEnv } from "../../config/env.js";
import { getGoogleAuth } from "./googleAuth.js";
import { childLogger } from "../../utils/logger.js";
import { APPROVAL_SHEET_COLUMNS, type ApprovalRow } from "../../types/approval.js";

const log = childLogger("sheetsClient");
const SHEET_TAB = "Approvals";

export interface SheetsClient {
  isMock: boolean;
  ensureHeader(): Promise<void>;
  appendRows(rows: ApprovalRow[]): Promise<void>;
  readRows(): Promise<ApprovalRow[]>;
  updateRow(contentId: string, patch: Partial<ApprovalRow>): Promise<void>;
}

/**
 * Real Google Sheets-backed client. Returns null when Google credentials or
 * GOOGLE_APPROVAL_SHEET_ID are missing — callers should use the local JSON
 * mock approval store (see services/approval.service.ts) instead.
 */
export function getSheetsClient(): SheetsClient | null {
  const env = getEnv();
  const auth = getGoogleAuth();
  if (!auth || !env.GOOGLE_APPROVAL_SHEET_ID) {
    return null;
  }

  const sheets = google.sheets({ version: "v4", auth: auth as any });
  const spreadsheetId = env.GOOGLE_APPROVAL_SHEET_ID;

  return {
    isMock: false,

    async ensureHeader() {
      await sheets.spreadsheets.values.update({
        spreadsheetId,
        range: `${SHEET_TAB}!A1`,
        valueInputOption: "RAW",
        requestBody: { values: [APPROVAL_SHEET_COLUMNS as string[]] },
      });
    },

    async appendRows(rows: ApprovalRow[]) {
      if (rows.length === 0) return;
      const values = rows.map((row) => APPROVAL_SHEET_COLUMNS.map((col) => String(row[col] ?? "")));
      await sheets.spreadsheets.values.append({
        spreadsheetId,
        range: `${SHEET_TAB}!A1`,
        valueInputOption: "RAW",
        insertDataOption: "INSERT_ROWS",
        requestBody: { values },
      });
      log.info({ count: rows.length }, "Appended rows to Google Sheet");
    },

    async readRows(): Promise<ApprovalRow[]> {
      const res = await sheets.spreadsheets.values.get({
        spreadsheetId,
        range: `${SHEET_TAB}!A2:Z10000`,
      });
      const values = res.data.values ?? [];
      return values.map((row) => rowArrayToApprovalRow(row));
    },

    async updateRow(contentId: string, patch: Partial<ApprovalRow>) {
      const res = await sheets.spreadsheets.values.get({
        spreadsheetId,
        range: `${SHEET_TAB}!A2:Z10000`,
      });
      const values = res.data.values ?? [];
      const rowIndex = values.findIndex((r) => r[0] === contentId);
      if (rowIndex === -1) {
        log.warn({ contentId }, "Could not find row to update in Google Sheet");
        return;
      }
      const existing = rowArrayToApprovalRow(values[rowIndex] ?? []);
      const merged: ApprovalRow = { ...existing, ...patch };
      const rowValues = APPROVAL_SHEET_COLUMNS.map((col) => String(merged[col] ?? ""));
      const sheetRowNumber = rowIndex + 2; // account for header row + 1-indexing
      await sheets.spreadsheets.values.update({
        spreadsheetId,
        range: `${SHEET_TAB}!A${sheetRowNumber}`,
        valueInputOption: "RAW",
        requestBody: { values: [rowValues] },
      });
    },
  };
}

function rowArrayToApprovalRow(row: string[]): ApprovalRow {
  const obj: Record<string, string> = {};
  APPROVAL_SHEET_COLUMNS.forEach((col, i) => {
    obj[col] = row[i] ?? "";
  });
  return obj as unknown as ApprovalRow;
}
