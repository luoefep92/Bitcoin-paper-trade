import { google } from "googleapis";
import { getEnv } from "../../config/env.js";
import { getGoogleAuth } from "./googleAuth.js";
import { childLogger } from "../../utils/logger.js";

const log = childLogger("docsClient");

export interface DocsClient {
  isMock: boolean;
  appendLongFormDraft(title: string, body: string): Promise<void>;
}

/**
 * Optional Google Docs client for long-form (YouTube long-form) script
 * drafts. Returns null when Google credentials or GOOGLE_APPROVAL_DOC_ID
 * are missing.
 */
export function getDocsClient(): DocsClient | null {
  const env = getEnv();
  const auth = getGoogleAuth();
  if (!auth || !env.GOOGLE_APPROVAL_DOC_ID) {
    return null;
  }

  const docs = google.docs({ version: "v1", auth: auth as any });
  const documentId = env.GOOGLE_APPROVAL_DOC_ID;

  return {
    isMock: false,
    async appendLongFormDraft(title: string, body: string) {
      const doc = await docs.documents.get({ documentId });
      const endIndex = doc.data.body?.content?.slice(-1)[0]?.endIndex ?? 1;
      const text = `\n\n## ${title}\n\n${body}\n`;
      await docs.documents.batchUpdate({
        documentId,
        requestBody: {
          requests: [
            {
              insertText: {
                location: { index: Math.max(1, endIndex - 1) },
                text,
              },
            },
          ],
        },
      });
      log.info({ title }, "Appended long-form draft to Google Doc");
    },
  };
}
