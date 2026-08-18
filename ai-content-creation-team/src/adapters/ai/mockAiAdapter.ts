import type { AiAdapter, AiCompletionRequest } from "./aiClient.js";
import {
  DEFAULT_AUDIENCE,
  DEFAULT_NICHE_NAME,
  DEFAULT_NICHE_DESCRIPTION,
  AESTHETIC_REFERENCE,
} from "../../config/constants.js";
import { STYLE_SYSTEM } from "../../config/styleGuide.js";
import { getPlatformRule } from "../../config/platformRules.js";
import type { Platform } from "../../types/platforms.js";
import { nowIso } from "../../utils/dates.js";
import { newId } from "../../utils/ids.js";

/**
 * Deterministic, dependency-free "AI" used for MOCK_MODE and as the
 * automatic fallback when no provider credentials are configured. It does
 * not call any network API — it fabricates schema-shaped, contextually
 * relevant JSON so the full pipeline runs end-to-end offline.
 */
export const mockAiAdapter: AiAdapter = {
  name: "mock",
  isMock: true,
  async complete(req: AiCompletionRequest): Promise<string> {
    const hint = req.responseHint ?? "generic";
    const ctx = req.context ?? {};
    switch (hint) {
      case "trend_brief":
        return JSON.stringify(buildTrendBrief());
      case "hook_set":
        return JSON.stringify(buildHookSet(ctx));
      case "platform_draft":
        return JSON.stringify(buildPlatformDraft(ctx));
      case "design_brief":
        return JSON.stringify(buildDesignBrief(ctx));
      case "content_score":
        return JSON.stringify(buildContentScore(ctx));
      case "learning_insights":
        return JSON.stringify(buildLearningInsights(ctx));
      default:
        return JSON.stringify({ note: "mock generic response", receivedPrompt: req.prompt.slice(0, 120) });
    }
  },
};

function buildTrendBrief() {
  return {
    id: newId("trend"),
    generatedAt: nowIso(),
    audience: DEFAULT_AUDIENCE,
    language: "en",
    summary:
      `Mock research indicates "${DEFAULT_NICHE_NAME}" is the strongest opportunity: ` +
      "high repeatability, low filming dependency, strong affiliate/digital-product monetization, " +
      "and consistent youth engagement across short-form and text platforms.",
    niche: {
      niche: DEFAULT_NICHE_NAME,
      audience: DEFAULT_AUDIENCE,
      rationale: DEFAULT_NICHE_DESCRIPTION,
      monetizationPotential: "high",
      repeatability: "high",
      visualPotential: "high",
      crossPlatformFit: "high",
      pillars: [
        {
          id: "pillar_ai_tools",
          name: "AI Tool Breakdowns",
          description: "Fast reviews and 'stacks' of AI tools students/creators actually use.",
          whyItWorks: "Discovery + utility content is highly saveable and shareable.",
          monetizationPaths: ["affiliate", "AI tool directory", "sponsorships"],
        },
        {
          id: "pillar_study_systems",
          name: "Study & Productivity Systems",
          description: "Notion/Canva setups, study schedules, workflow templates.",
          whyItWorks: "Evergreen, repeatable, strong digital-product tie-in.",
          monetizationPaths: ["digital templates", "Notion packs", "mini-courses"],
        },
        {
          id: "pillar_digital_income",
          name: "Digital Income & Side Hustles",
          description: "Realistic breakdowns of student-friendly online income paths.",
          whyItWorks: "High aspirational pull for Gen Z/Alpha, strong watch time.",
          monetizationPaths: ["paid newsletter", "affiliate", "community"],
        },
        {
          id: "pillar_internet_culture",
          name: "Internet Culture Commentary",
          description: "Fast takes on internet/AI culture shifts relevant to young creators.",
          whyItWorks: "Drives comments and shares; keeps the account culturally current.",
          monetizationPaths: ["sponsorships", "community"],
        },
      ],
    },
    platformOpportunities: [
      { platform: "tiktok", opportunity: "AI tool 'stack' countdowns", formatRecommendation: "short_video", confidence: "high" },
      { platform: "instagram_reels", opportunity: "Before/after productivity glow-ups", formatRecommendation: "short_video", confidence: "high" },
      { platform: "instagram_carousel", opportunity: "Step-by-step template breakdowns", formatRecommendation: "carousel", confidence: "high" },
      { platform: "youtube_shorts", opportunity: "One-tool-one-problem explainers", formatRecommendation: "short_video", confidence: "medium" },
      { platform: "youtube_long", opportunity: "Full study/creator system walkthroughs", formatRecommendation: "long_video", confidence: "medium" },
      { platform: "x", opportunity: "Threads ranking AI tools by use case", formatRecommendation: "thread", confidence: "medium" },
      { platform: "linkedin", opportunity: "Career-relevant AI productivity takes", formatRecommendation: "text_post", confidence: "medium" },
    ],
    competitorPatterns: [
      { platform: "tiktok", handleOrAccountType: "AI tool review creators", pattern: "Fast cuts, on-screen captions, 'POV: you found the tool that...' openers", estimatedEngagement: "high" },
      { platform: "instagram_carousel", handleOrAccountType: "Productivity/template creators", pattern: "Big bold headline slide 1, tool screenshots, CTA final slide", estimatedEngagement: "high" },
      { platform: "x", handleOrAccountType: "Build-in-public / AI creators", pattern: "Numbered thread with one tool/tip per tweet", estimatedEngagement: "medium" },
    ],
    hashtagClusters: [
      { platform: "tiktok", hashtags: ["#aitools", "#studytok", "#productivity", "#genz", "#sidehustle"], theme: "AI + productivity" },
      { platform: "instagram_reels", hashtags: ["#aitools", "#productivityhacks", "#studentlife", "#creatoreconomy", "#notiontemplates"], theme: "AI + productivity" },
      { platform: "x", hashtags: ["#buildinpublic", "#AI"], theme: "AI + creator economy" },
      { platform: "linkedin", hashtags: ["#ArtificialIntelligence", "#Productivity", "#CreatorEconomy", "#FutureOfWork"], theme: "career-relevant AI" },
    ],
    hookPatterns: [
      { style: "curiosity_gap", example: "The AI tool nobody's talking about yet...", whyItWorks: "Creates an information gap the viewer must resolve." },
      { style: "i_tried_x", example: "I tried 5 AI study tools so you don't have to", whyItWorks: "Signals effort + saves the viewer time." },
      { style: "contrarian", example: "Stop using ChatGPT for this one thing", whyItWorks: "Challenges assumption, invites debate/comments." },
      { style: "before_after", example: "My study setup before vs after AI", whyItWorks: "Visual proof of transformation." },
      { style: "utility_first", example: "3 free AI tools that do your homework research for you", whyItWorks: "Immediate, concrete value." },
    ],
    sourcesUsed: [
      "mock:tiktok-hashtag-trends",
      "mock:instagram-creator-patterns",
      "mock:youtube-shorts-trends",
      "mock:x-viral-threads",
      "mock:linkedin-creator-posts",
      "mock:product-hunt-ai-directory",
    ],
  };
}

function buildHookSet(ctx: Record<string, unknown>) {
  const title = (ctx.title as string) ?? "AI tools that save you hours";
  const platform = (ctx.platform as string) ?? "tiktok";
  const hooks = [
    `The AI tool nobody's talking about for "${title}"`,
    `I tried every AI tool for "${title}" so you don't have to`,
    `POV: you just found the "${title}" shortcut`,
    `Stop doing "${title}" the slow way`,
    `3 AI tools that fixed my "${title}" problem`,
    `Nobody told me this about "${title}"`,
    `Before vs after using AI for "${title}"`,
    `Rank these "${title}" tools with me`,
    `This is your sign to fix "${title}" today`,
    `The mistake everyone makes with "${title}"`,
  ];
  return {
    contentIdeaId: (ctx.contentIdeaId as string) ?? newId("idea"),
    hooks,
    bestHook: hooks[1],
    bestHookRationale:
      "The 'I tried X so you don't have to' pattern tests consistently well for utility content " +
      "because it signals effort on the creator's behalf and promises a time-saving payoff.",
    platformVariants: hooks.slice(0, 3).map((text, i) => ({
      platform: platform as Platform,
      text,
      style: (["curiosity_gap", "i_tried_x", "pov"] as const)[i],
    })),
  };
}

function buildPlatformDraft(ctx: Record<string, unknown>) {
  const platform = (ctx.platform as Platform) ?? "tiktok";
  const title = (ctx.title as string) ?? "AI tools that save you hours";
  const hook = (ctx.hook as string) ?? `I tried every AI tool for "${title}" so you don't have to`;
  const rule = getPlatformRule(platform);
  const hashtagCount = Math.min(rule.hashtagRange.max, Math.max(rule.hashtagRange.min, 4));
  const hashtags = ["#aitools", "#studytok", "#productivity", "#genz", "#sidehustle", "#creatoreconomy"].slice(
    0,
    hashtagCount
  );

  const base = {
    contentIdeaId: (ctx.contentIdeaId as string) ?? newId("idea"),
    platform,
    format: rule.format,
    title,
    hook,
    caption: `${hook}. Here's exactly what worked (and what didn't). Save this for later.`,
    hashtags,
    cta: rule.ctaGuidance.split(",")[0]?.trim() ?? "Save this for later",
    description: `${title} — a fast, no-fluff breakdown for students and young creators.`,
  };

  if (platform === "instagram_carousel") {
    return {
      ...base,
      script: "",
      carouselSlides: [
        { index: 1, headline: title, body: "Here's what actually works.", visualNote: "Bold headline, high-contrast background." },
        { index: 2, headline: "The problem", body: "Most people waste hours doing this manually.", visualNote: "Simple icon + short line of text." },
        { index: 3, headline: "Tool #1", body: "Does X in seconds instead of an hour.", visualNote: "Screenshot-style mock UI." },
        { index: 4, headline: "Tool #2", body: "Free tier is enough for most students.", visualNote: "Screenshot-style mock UI." },
        { index: 5, headline: "Tool #3", body: "Best for teams/collab.", visualNote: "Screenshot-style mock UI." },
        { index: 6, headline: "Save this", body: "Follow for more AI + productivity breakdowns.", visualNote: "CTA slide, brand colors, bold type." },
      ],
    };
  }

  if (platform === "x") {
    return {
      ...base,
      script: "",
      threadTweets: [
        hook,
        "1/ Most people don't know these tools exist yet.",
        "2/ Tool #1 — does the boring part for you in seconds.",
        "3/ Tool #2 — free tier is genuinely enough for school.",
        "4/ Tool #3 — best if you're working with a group.",
        "5/ Bookmark this thread, you'll want it later.",
      ],
    };
  }

  if (platform === "youtube_long") {
    return {
      ...base,
      script:
        `Open on hook: "${hook}"\n\n` +
        "Section 1 — The problem most students/creators have.\n" +
        "Section 2 — Tool walkthrough #1 with on-screen demo.\n" +
        "Section 3 — Tool walkthrough #2 with on-screen demo.\n" +
        "Section 4 — Tool walkthrough #3 with on-screen demo.\n" +
        "Close — recap + CTA to subscribe and grab the free template.",
      chapters: [
        { time: "0:00", label: "Hook" },
        { time: "0:20", label: "The problem" },
        { time: "1:30", label: "Tool #1" },
        { time: "3:30", label: "Tool #2" },
        { time: "5:30", label: "Tool #3" },
        { time: "7:30", label: "Recap + CTA" },
      ],
      monetizationCta: "Grab the free template linked in the description.",
    };
  }

  if (platform === "linkedin") {
    return {
      ...base,
      script: "",
      caption:
        `${title}\n\nMost students and young creators are still doing this manually. Here's what changed for me:\n\n` +
        "→ Tool #1 cut research time by 80%\n→ Tool #2 replaced a $30/mo subscription\n→ Tool #3 made group work painless\n\n" +
        "None of this requires a technical background — just knowing what to use, and when.\n\n" +
        "What's the one AI tool that's actually changed how you work?",
    };
  }

  // short_video platforms: tiktok, instagram_reels, youtube_shorts
  return {
    ...base,
    script:
      `[Hook - 0-2s] "${hook}"\n` +
      "[0-5s] Quick establishing shot / on-screen text of the problem.\n" +
      "[5-15s] Tool #1 demo, on-screen caption with the key benefit.\n" +
      "[15-25s] Tool #2 demo, on-screen caption with the key benefit.\n" +
      "[25-35s] Tool #3 demo, on-screen caption with the key benefit.\n" +
      `[35-45s] CTA: "${base.cta}"`,
    pinnedComment: "Which one are you trying first? 👇",
    monetizationCta: "Full list + free template in bio.",
  };
}

function buildDesignBrief(ctx: Record<string, unknown>) {
  const platform = (ctx.platform as Platform) ?? "tiktok";
  const title = (ctx.title as string) ?? "AI tools that save you hours";
  const rule = getPlatformRule(platform);
  const palette = Object.values(STYLE_SYSTEM.palette);

  const assetPrompts = [
    {
      id: newId("asset"),
      purpose: (platform === "youtube_long" ? "thumbnail" : platform === "instagram_carousel" ? "carousel_slide" : "cover") as
        | "thumbnail"
        | "cover"
        | "carousel_slide",
      prompt:
        `${AESTHETIC_REFERENCE}-inspired cover: bold condensed headline "${title.slice(0, 40)}", ` +
        `electric blue to cyber lime gradient background, high contrast, glassy UI accents, ${rule.aspectRatio} aspect ratio.`,
      aspectRatio: rule.aspectRatio === "n/a" ? "1:1" : rule.aspectRatio,
    },
  ];

  const base = {
    contentIdeaId: (ctx.contentIdeaId as string) ?? newId("idea"),
    platform,
    aestheticReference: AESTHETIC_REFERENCE,
    palette,
    typographyDirection: `${STYLE_SYSTEM.typography.headline} for headlines, ${STYLE_SYSTEM.typography.body} for body copy.`,
    layoutPrinciples: [...STYLE_SYSTEM.layout],
    motionDirection: STYLE_SYSTEM.motion.join(" "),
    assetPrompts,
  };

  if (platform === "instagram_carousel") {
    return {
      ...base,
      carouselLayout: {
        slideCount: 6,
        aspectRatio: "4:5",
        rules: [...STYLE_SYSTEM.carousel],
      },
    };
  }

  if (platform === "youtube_long") {
    return {
      ...base,
      thumbnailBrief: {
        headline: title.slice(0, 40),
        visualFocus: "Single bold focal object (device/tool icon) + face reaction cutout if available.",
        contrastNote: "Use deep charcoal background with cyber lime or electric blue headline text for max contrast.",
      },
    };
  }

  return {
    ...base,
    videoOverlayDirection: {
      openHook: "Kinetic text of the hook line appears within the first 1-2 seconds.",
      kineticTextNotes: "Short caption bursts synced to voiceover beats, not full sentences at once.",
      pacingNotes: "Cut every 1.5-3 seconds; no static frame longer than 3 seconds.",
      colorTreatment: "High-contrast grade, punchy saturation, electric blue / cyber lime accent overlays.",
    },
  };
}

function buildContentScore(ctx: Record<string, unknown>) {
  const platform = (ctx.platform as Platform) ?? "tiktok";
  const contentIdeaId = (ctx.contentIdeaId as string) ?? newId("idea");
  // Deterministic pseudo-scores in a believable 6-9 band so mock output looks realistic.
  const seed = hashToUnit(contentIdeaId + platform);
  const s = (base: number) => Math.round((base + seed * 2 - 1) * 10) / 10;
  const dims = {
    hookStrength: clamp(s(7.8)),
    platformFit: clamp(s(8.2)),
    clarity: clamp(s(8.0)),
    shareability: clamp(s(7.5)),
    saveability: clamp(s(7.9)),
    commentPotential: clamp(s(6.9)),
    monetizationPotential: clamp(s(7.6)),
    brandFit: clamp(s(8.4)),
    visualPotential: clamp(s(8.1)),
  };
  const overall = Math.round((Object.values(dims).reduce((a, b) => a + b, 0) / Object.values(dims).length) * 10) / 10;
  return {
    contentIdeaId,
    platform,
    ...dims,
    overall,
    notes: "Mock score derived from platform-fit heuristics; replace with a real AI provider for production scoring.",
  };
}

function buildLearningInsights(ctx: Record<string, unknown>) {
  const count = Math.max(1, Math.min(5, (ctx.count as number) ?? 3));
  const templates = [
    {
      insight: "Short-form hooks using 'I tried X so you don't have to' outperform generic listicle hooks.",
      evidence: "Higher average completion rate across mock TikTok/Reels metrics.",
      recommendedAction: "Prioritize the i_tried_x hook style for the next content batch.",
      confidence: "medium" as const,
    },
    {
      insight: "Carousels with a bold single-headline first slide get more saves.",
      evidence: "Save rate correlates with first-slide clarity in performance mock data.",
      recommendedAction: "Enforce a max 6-word headline rule for carousel slide 1.",
      confidence: "medium" as const,
    },
    {
      insight: "LinkedIn posts framed around career relevance outperform generic AI news posts.",
      evidence: "Comment rate is higher on posts tying AI tools to job/skill outcomes.",
      recommendedAction: "Anchor LinkedIn captions to a career or income outcome.",
      confidence: "low" as const,
    },
    {
      insight: "YouTube Shorts under 30 seconds retain better than those pushing 60 seconds.",
      evidence: "Completion rate drops sharply past the 30s mark in mock analytics.",
      recommendedAction: "Cap Shorts scripts at ~30 seconds unless the topic needs more.",
      confidence: "medium" as const,
    },
    {
      insight: "X threads with a numbered structure get more bookmarks than prose threads.",
      evidence: "Bookmark proxy metric higher for numbered vs. narrative threads in mock data.",
      recommendedAction: "Default to numbered thread structure for utility content.",
      confidence: "low" as const,
    },
  ];
  return templates.slice(0, count).map((t) => ({
    id: newId("insight"),
    generatedAt: nowIso(),
    ...t,
  }));
}

function hashToUnit(input: string): number {
  let hash = 0;
  for (let i = 0; i < input.length; i++) {
    hash = (hash * 31 + input.charCodeAt(i)) >>> 0;
  }
  return (hash % 1000) / 1000;
}

function clamp(n: number): number {
  return Math.max(0, Math.min(10, n));
}
