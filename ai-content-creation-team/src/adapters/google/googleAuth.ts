import { readFileSync } from "node:fs";
import { google } from "googleapis";
import { getEnv } from "../../config/env.js";
import { childLogger } from "../../utils/logger.js";

const log = childLogger("googleAuth");

const SCOPES = [
  "https://www.googleapis.com/auth/spreadsheets",
  "https://www.googleapis.com/auth/documents",
  "https://www.googleapis.com/auth/drive.file",
];

/**
 * Returns an authenticated googleapis auth client, or null when no
 * credentials are configured (callers should fall back to local mock mode).
 * Supports either a service account JSON (recommended for server-to-server
 * automation) or an OAuth2 client + refresh token (recommended when
 * publishing must act as a specific human Google account).
 */
export function getGoogleAuth() {
  const env = getEnv();

  if (env.GOOGLE_SERVICE_ACCOUNT_JSON) {
    try {
      const raw = env.GOOGLE_SERVICE_ACCOUNT_JSON.trim().startsWith("{")
        ? env.GOOGLE_SERVICE_ACCOUNT_JSON
        : readFileSync(env.GOOGLE_SERVICE_ACCOUNT_JSON, "utf-8");
      const credentials = JSON.parse(raw);
      return new google.auth.GoogleAuth({ credentials, scopes: SCOPES });
    } catch (err) {
      log.error({ err }, "Failed to parse GOOGLE_SERVICE_ACCOUNT_JSON");
      return null;
    }
  }

  if (env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET && env.GOOGLE_REFRESH_TOKEN) {
    const oauth2Client = new google.auth.OAuth2(
      env.GOOGLE_CLIENT_ID,
      env.GOOGLE_CLIENT_SECRET,
      env.GOOGLE_REDIRECT_URI
    );
    oauth2Client.setCredentials({ refresh_token: env.GOOGLE_REFRESH_TOKEN });
    return oauth2Client;
  }

  return null;
}
