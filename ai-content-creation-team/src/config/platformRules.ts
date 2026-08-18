import type { Platform, PlatformRule } from "../types/platforms.js";

/**
 * Editable defaults for every platform's format constraints. Agents and
 * services read from here instead of hardcoding numbers, so tuning the
 * rules (e.g. TikTok's ideal length) only requires editing this file.
 */
export const PLATFORM_RULES: Record<Platform, PlatformRule> = {
  tiktok: {
    platform: "tiktok",
    format: "short_video",
    aspectRatio: "9:16",
    recommendedLengthSeconds: { min: 15, max: 45 },
    captionGuidance: "Concise, punchy, one strong idea. Native slang, no corporate tone.",
    hashtagRange: { min: 3, max: 6 },
    ctaGuidance: "Comment, save, follow, link-in-bio if applicable.",
    assetGuidance: "Vertical video or generated storyboard frames, 9:16.",
  },
  instagram_reels: {
    platform: "instagram_reels",
    format: "short_video",
    aspectRatio: "9:16",
    recommendedLengthSeconds: { min: 7, max: 30 },
    captionGuidance: "1-2 short paragraphs, skimmable, can be more polished than TikTok.",
    hashtagRange: { min: 5, max: 12 },
    ctaGuidance: "Save/share/comment.",
    assetGuidance: "Vertical video, 9:16.",
  },
  instagram_carousel: {
    platform: "instagram_carousel",
    format: "carousel",
    aspectRatio: "4:5",
    captionGuidance: "Short intro hook caption; each slide carries its own headline + body.",
    hashtagRange: { min: 5, max: 12 },
    ctaGuidance: "Final slide must be a save/share/follow CTA.",
    assetGuidance: "5-8 slides, one clear idea per slide, 4:5 preferred (1:1 optional).",
    extra: { minSlides: 5, maxSlides: 8, aspectRatioAlt: "1:1" },
  },
  youtube_shorts: {
    platform: "youtube_shorts",
    format: "short_video",
    aspectRatio: "9:16",
    recommendedLengthSeconds: { min: 15, max: 60 },
    captionGuidance: "Title = curiosity + keyword. Description short with CTA.",
    hashtagRange: { min: 3, max: 5 },
    ctaGuidance: "Subscribe, comment, watch next.",
    assetGuidance: "Vertical video, 9:16.",
  },
  youtube_long: {
    platform: "youtube_long",
    format: "long_video",
    aspectRatio: "16:9",
    recommendedLengthSeconds: { min: 360, max: 720 },
    captionGuidance: "Title = SEO + curiosity. Description structured with timestamps.",
    hashtagRange: { min: 3, max: 5 },
    ctaGuidance: "Subscribe, comment, click link in description.",
    assetGuidance: "16:9 video with chapters; thumbnail is high-contrast, 2-5 words max.",
    toneNotes: "Chapters required for videos over 3 minutes.",
  },
  x: {
    platform: "x",
    format: "thread",
    aspectRatio: "n/a",
    captionGuidance: "Hook must land in the first line/tweet. Keep under platform character limits.",
    hashtagRange: { min: 0, max: 2 },
    ctaGuidance: "Reply, bookmark, follow.",
    assetGuidance: "Optional single image or none; thread text carries the content.",
    extra: { minThreadTweets: 5, maxThreadTweets: 9 },
  },
  linkedin: {
    platform: "linkedin",
    format: "text_post",
    aspectRatio: "n/a",
    captionGuidance:
      "Smart, practical, less slang than other platforms. Default length 900-1500 characters.",
    hashtagRange: { min: 3, max: 5 },
    ctaGuidance: "Comment or save.",
    assetGuidance: "Optional document-style carousel or plain text post.",
    toneNotes: "Thought-leadership tone; can also be a document-style carousel.",
    extra: { minChars: 900, maxChars: 1500 },
  },
};

export function getPlatformRule(platform: Platform): PlatformRule {
  const rule = PLATFORM_RULES[platform];
  if (!rule) throw new Error(`No platform rule defined for "${platform}"`);
  return rule;
}
