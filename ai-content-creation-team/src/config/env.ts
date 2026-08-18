import { config as loadDotenv } from "dotenv";
import { z } from "zod";

// Load .env into process.env as early as possible. Safe to call even when
// no .env file exists (e.g. mock-mode CI runs) — it silently no-ops.
loadDotenv();

/**
 * All environment variables are optional at the schema level because this
 * project must run end-to-end in mock mode with zero credentials. Each
 * adapter decides at runtime whether it has enough config to go "live";
 * otherwise it falls back to its mock implementation.
 */
const envSchema = z.object({
  NODE_ENV: z.string().default("development"),
  LOG_LEVEL: z.string().default("info"),
  TIMEZONE: z.string().default("UTC"),
  DATABASE_URL: z.string().default("file:./data/content-team.sqlite"),
  MOCK_MODE: z
    .string()
    .default("true")
    .transform((v) => v === "true" || v === "1"),

  AI_PROVIDER: z.enum(["openai", "anthropic", "gemini", "mock"]).default("mock"),
  OPENAI_API_KEY: z.string().optional(),
  ANTHROPIC_API_KEY: z.string().optional(),
  GEMINI_API_KEY: z.string().optional(),
  AI_MODEL_TEXT: z.string().default("gpt-4o-mini"),
  AI_MODEL_REASONING: z.string().default("gpt-4o"),

  SEARCH_PROVIDER: z.enum(["tavily", "serpapi", "brave", "mock"]).default("mock"),
  TAVILY_API_KEY: z.string().optional(),
  SERPAPI_API_KEY: z.string().optional(),
  BRAVE_SEARCH_API_KEY: z.string().optional(),

  IMAGE_PROVIDER: z.enum(["openai", "replicate", "stability", "mock"]).default("mock"),
  OPENAI_IMAGE_API_KEY: z.string().optional(),
  REPLICATE_API_TOKEN: z.string().optional(),
  STABILITY_API_KEY: z.string().optional(),

  GOOGLE_CLIENT_ID: z.string().optional(),
  GOOGLE_CLIENT_SECRET: z.string().optional(),
  GOOGLE_REDIRECT_URI: z.string().optional(),
  GOOGLE_REFRESH_TOKEN: z.string().optional(),
  GOOGLE_SERVICE_ACCOUNT_JSON: z.string().optional(),
  GOOGLE_APPROVAL_SHEET_ID: z.string().optional(),
  GOOGLE_APPROVAL_DOC_ID: z.string().optional(),
  GOOGLE_DRIVE_ASSET_FOLDER_ID: z.string().optional(),

  TIKTOK_CLIENT_KEY: z.string().optional(),
  TIKTOK_CLIENT_SECRET: z.string().optional(),
  TIKTOK_ACCESS_TOKEN: z.string().optional(),
  TIKTOK_REFRESH_TOKEN: z.string().optional(),
  TIKTOK_OPEN_ID: z.string().optional(),

  META_APP_ID: z.string().optional(),
  META_APP_SECRET: z.string().optional(),
  META_ACCESS_TOKEN: z.string().optional(),
  INSTAGRAM_BUSINESS_ACCOUNT_ID: z.string().optional(),
  FACEBOOK_PAGE_ID: z.string().optional(),

  YOUTUBE_CLIENT_ID: z.string().optional(),
  YOUTUBE_CLIENT_SECRET: z.string().optional(),
  YOUTUBE_REFRESH_TOKEN: z.string().optional(),
  YOUTUBE_CHANNEL_ID: z.string().optional(),

  X_API_KEY: z.string().optional(),
  X_API_SECRET: z.string().optional(),
  X_ACCESS_TOKEN: z.string().optional(),
  X_ACCESS_TOKEN_SECRET: z.string().optional(),
  X_BEARER_TOKEN: z.string().optional(),

  LINKEDIN_CLIENT_ID: z.string().optional(),
  LINKEDIN_CLIENT_SECRET: z.string().optional(),
  LINKEDIN_ACCESS_TOKEN: z.string().optional(),
  LINKEDIN_ORGANIZATION_ID: z.string().optional(),
  LINKEDIN_PERSON_ID: z.string().optional(),

  STORAGE_PROVIDER: z.enum(["local", "s3", "r2"]).default("local"),
  S3_ACCESS_KEY_ID: z.string().optional(),
  S3_SECRET_ACCESS_KEY: z.string().optional(),
  S3_BUCKET: z.string().optional(),
  S3_REGION: z.string().optional(),
  R2_ACCOUNT_ID: z.string().optional(),
  R2_ACCESS_KEY_ID: z.string().optional(),
  R2_SECRET_ACCESS_KEY: z.string().optional(),
  R2_BUCKET: z.string().optional(),
});

export type Env = z.infer<typeof envSchema>;

let cachedEnv: Env | undefined;

/** Lazily parses and caches process.env. Never throws on missing optional keys. */
export function getEnv(): Env {
  if (!cachedEnv) {
    const parsed = envSchema.safeParse(process.env);
    if (!parsed.success) {
      // Only truly malformed values (wrong enum, etc.) land here since
      // everything else is optional-with-defaults.
      console.error("Invalid environment configuration:", parsed.error.flatten().fieldErrors);
      throw new Error("Invalid environment configuration. See details above.");
    }
    cachedEnv = parsed.data;
  }
  return cachedEnv;
}

/** True when the given AI/search/image/Google/platform credentials are absent. */
export function isMockMode(specificKeysPresent: boolean): boolean {
  const env = getEnv();
  if (env.MOCK_MODE) return true;
  return !specificKeysPresent;
}
