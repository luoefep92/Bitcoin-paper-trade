import { describe, it, expect } from "vitest";
import { adaptIdeaToAllPlatforms } from "../src/services/contentAdaptation.service.js";
import { ALL_PLATFORMS } from "../src/types/platforms.js";
import type { ContentIdea, TrendBrief } from "../src/types/content.js";

const trendBrief: TrendBrief = {
  id: "trend_test01",
  generatedAt: new Date().toISOString(),
  audience: "Gen Z / Gen Alpha",
  language: "en",
  summary: "Test trend brief",
  niche: {
    niche: "AI-powered glow-up for students and young creators",
    audience: "Gen Z / Gen Alpha",
    rationale: "Test rationale",
    monetizationPotential: "high",
    repeatability: "high",
    visualPotential: "high",
    crossPlatformFit: "high",
    pillars: [
      {
        id: "pillar_ai_tools",
        name: "AI Tool Breakdowns",
        description: "Test pillar",
        whyItWorks: "Test",
        monetizationPaths: ["affiliate"],
      },
    ],
  },
  platformOpportunities: [],
  competitorPatterns: [],
  hashtagClusters: [],
  hookPatterns: [],
  sourcesUsed: ["mock:test"],
};

const idea: ContentIdea = {
  id: "idea_test01",
  weekOf: "2026-W02",
  pillarId: "pillar_ai_tools",
  title: "3 AI tools that save you hours",
  angle: "3 tools that solve homework research in minutes",
  targetPlatforms: [...ALL_PLATFORMS],
  desiredEmotion: "curiosity",
  notes: "",
};

describe("contentAdaptation.service", () => {
  it("turns one content idea into platform-native drafts for every target platform", async () => {
    const adaptations = await adaptIdeaToAllPlatforms(idea, trendBrief);

    expect(adaptations).toHaveLength(ALL_PLATFORMS.length);
    const platforms = adaptations.map((a) => a.platform).sort();
    expect(platforms).toEqual([...ALL_PLATFORMS].sort());

    for (const { platform, draft, hookSet } of adaptations) {
      expect(draft.platform).toBe(platform);
      expect(draft.title).toBeTruthy();
      expect(draft.hook).toBeTruthy();
      expect(draft.hashtags.length).toBeGreaterThanOrEqual(0);
      expect(hookSet.hooks.length).toBeGreaterThan(0);
    }

    const carousel = adaptations.find((a) => a.platform === "instagram_carousel");
    expect(carousel?.draft.carouselSlides?.length).toBeGreaterThan(0);

    const thread = adaptations.find((a) => a.platform === "x");
    expect(thread?.draft.threadTweets?.length).toBeGreaterThan(0);

    const longForm = adaptations.find((a) => a.platform === "youtube_long");
    expect(longForm?.draft.chapters?.length).toBeGreaterThan(0);
  });
});
