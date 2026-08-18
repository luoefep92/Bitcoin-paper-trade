import { readFile } from "node:fs/promises";
import { basename } from "node:path";
import { Readable } from "node:stream";
import { google } from "googleapis";
import { getEnv } from "../../config/env.js";
import { getGoogleAuth } from "./googleAuth.js";
import { childLogger } from "../../utils/logger.js";

const log = childLogger("driveClient");

export interface DriveClient {
  isMock: boolean;
  uploadAsset(localPath: string, mimeType: string): Promise<string>;
}

/**
 * Optional Google Drive client used to host design asset previews that get
 * linked from the approval sheet's asset_preview_url column. Returns null
 * when Google credentials or GOOGLE_DRIVE_ASSET_FOLDER_ID are missing —
 * callers should fall back to local file:// paths.
 */
export function getDriveClient(): DriveClient | null {
  const env = getEnv();
  const auth = getGoogleAuth();
  if (!auth || !env.GOOGLE_DRIVE_ASSET_FOLDER_ID) {
    return null;
  }

  const drive = google.drive({ version: "v3", auth: auth as any });
  const folderId = env.GOOGLE_DRIVE_ASSET_FOLDER_ID;

  return {
    isMock: false,
    async uploadAsset(localPath: string, mimeType: string): Promise<string> {
      const fileContent = await readFile(localPath);
      const res = await drive.files.create({
        requestBody: { name: basename(localPath), parents: [folderId] },
        media: { mimeType, body: Readable.from(fileContent) },
        fields: "id, webViewLink",
      });
      await drive.permissions.create({
        fileId: res.data.id ?? undefined,
        requestBody: { role: "reader", type: "anyone" },
      });
      log.info({ localPath, id: res.data.id }, "Uploaded asset to Google Drive");
      return res.data.webViewLink ?? `https://drive.google.com/file/d/${res.data.id}/view`;
    },
  };
}
