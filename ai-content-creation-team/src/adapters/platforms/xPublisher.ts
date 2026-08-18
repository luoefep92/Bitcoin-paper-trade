import { createHmac } from "node:crypto";
import { getEnv } from "../../config/env.js";
import { childLogger } from "../../utils/logger.js";
import { nowIso } from "../../utils/dates.js";
import { withRetry } from "../../utils/retry.js";
import { assertApproved, type PlatformPublisherAdapter, type PublishRequest } from "./platformPublisher.js";
import type { PublishResult } from "../../types/publish.js";

const log = childLogger("xPublisher");

/**
 * X (Twitter) API v2 adapter. Posts a single tweet, or a thread when
 * `threadTweets` were generated (each reply chained to the previous tweet id).
 *
 * TODO: Posting requires an X API tier with write access (the free tier is
 * read-only as of recent API changes) — see docs/platform-requirements.md.
 * OAuth 1.0a user-context signing is implemented below; swap to OAuth2 user
 * context if you'd rather manage a bearer/refresh flow.
 */
export const xPublisher: PlatformPublisherAdapter = {
  platform: "x",
  isMock: false,
  async publish({ row }: PublishRequest): Promise<PublishResult> {
    const blocked = assertApproved(row);
    if (blocked) return blocked;

    try {
      return await withRetry(async () => {
        const tweets = row.script_or_body.includes("\n---\n")
          ? row.script_or_body.split("\n---\n")
          : [row.script_or_body || row.caption];

        let previousId: string | undefined;
        let firstId: string | undefined;
        for (const text of tweets) {
          const body: Record<string, unknown> = { text };
          if (previousId) body.reply = { in_reply_to_tweet_id: previousId };
          const res = await postTweet(body);
          previousId = res.data.id;
          firstId ??= res.data.id;
        }

        log.info({ contentId: row.content_id, tweetId: firstId }, "X thread published");

        return {
          contentId: row.content_id,
          platform: "x" as const,
          success: true,
          platformPostId: firstId,
          platformUrl: `https://x.com/i/web/status/${firstId}`,
          publishedAt: nowIso(),
          isMock: false,
        };
      });
    } catch (err) {
      return {
        contentId: row.content_id,
        platform: "x",
        success: false,
        errorMessage: (err as Error).message,
        publishedAt: nowIso(),
        isMock: false,
      };
    }
  },
};

async function postTweet(body: Record<string, unknown>): Promise<{ data: { id: string } }> {
  const res = await fetch("https://api.twitter.com/2/tweets", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: buildOAuth1Header("POST", "https://api.twitter.com/2/tweets"),
    },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`X API error ${res.status}: ${await res.text()}`);
  return (await res.json()) as { data: { id: string } };
}

/** Minimal OAuth 1.0a signing for X API user-context requests. */
function buildOAuth1Header(method: string, url: string): string {
  const env = getEnv();
  const oauthParams: Record<string, string> = {
    oauth_consumer_key: env.X_API_KEY ?? "",
    oauth_nonce: Math.random().toString(36).slice(2),
    oauth_signature_method: "HMAC-SHA1",
    oauth_timestamp: String(Math.floor(Date.now() / 1000)),
    oauth_token: env.X_ACCESS_TOKEN ?? "",
    oauth_version: "1.0",
  };
  const paramString = Object.entries(oauthParams)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
    .join("&");
  const baseString = `${method}&${encodeURIComponent(url)}&${encodeURIComponent(paramString)}`;
  const signingKey = `${encodeURIComponent(env.X_API_SECRET ?? "")}&${encodeURIComponent(env.X_ACCESS_TOKEN_SECRET ?? "")}`;
  const signature = createHmac("sha1", signingKey).update(baseString).digest("base64");
  const headerParams = { ...oauthParams, oauth_signature: signature };
  return (
    "OAuth " +
    Object.entries(headerParams)
      .map(([k, v]) => `${encodeURIComponent(k)}="${encodeURIComponent(v)}"`)
      .join(", ")
  );
}
