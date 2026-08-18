import { z } from "zod";

/** Every social platform the content team publishes to. */
export const PlatformSchema = z.enum([
  "tiktok",
  "instagram_reels",
  "instagram_carousel",
  "youtube_shorts",
  "youtube_long",
  "x",
  "linkedin",
]);
export type Platform = z.infer<typeof PlatformSchema>;

export const ALL_PLATFORMS: Platform[] = [
  "tiktok",
  "instagram_reels",
  "instagram_carousel",
  "youtube_shorts",
  "youtube_long",
  "x",
  "linkedin",
];

/** Content format independent of platform (a platform can host more than one). */
export const ContentFormatSchema = z.enum([
  "short_video",
  "long_video",
  "carousel",
  "text_post",
  "thread",
]);
export type ContentFormat = z.infer<typeof ContentFormatSchema>;

export interface PlatformRule {
  platform: Platform;
  format: ContentFormat;
  aspectRatio: string;
  recommendedLengthSeconds?: { min: number; max: number };
  captionGuidance: string;
  hashtagRange: { min: number; max: number };
  ctaGuidance: string;
  assetGuidance: string;
  toneNotes?: string;
  extra?: Record<string, string | number>;
}
