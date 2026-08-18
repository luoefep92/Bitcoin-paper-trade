import { describe, it, expect } from "vitest";
import { PLATFORM_RULES, getPlatformRule } from "../src/config/platformRules.js";

describe("platformRules", () => {
  it("uses 9:16 for TikTok, Reels, and Shorts", () => {
    expect(getPlatformRule("tiktok").aspectRatio).toBe("9:16");
    expect(getPlatformRule("instagram_reels").aspectRatio).toBe("9:16");
    expect(getPlatformRule("youtube_shorts").aspectRatio).toBe("9:16");
  });

  it("defaults Instagram Carousel to 4:5", () => {
    expect(getPlatformRule("instagram_carousel").aspectRatio).toBe("4:5");
  });

  it("uses 16:9 for YouTube long-form", () => {
    expect(getPlatformRule("youtube_long").aspectRatio).toBe("16:9");
  });

  it("caps X hashtags at 2", () => {
    expect(getPlatformRule("x").hashtagRange.max).toBeLessThanOrEqual(2);
  });

  it("defines LinkedIn tone/character-count config", () => {
    const rule = getPlatformRule("linkedin");
    expect(rule.toneNotes).toBeTruthy();
    expect(rule.extra?.minChars).toBe(900);
    expect(rule.extra?.maxChars).toBe(1500);
  });

  it("has a rule for every platform", () => {
    const platforms = Object.keys(PLATFORM_RULES);
    expect(platforms.sort()).toEqual(
      [
        "tiktok",
        "instagram_reels",
        "instagram_carousel",
        "youtube_shorts",
        "youtube_long",
        "x",
        "linkedin",
      ].sort()
    );
  });
});
