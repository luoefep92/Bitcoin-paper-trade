import { z } from "zod";
import { PlatformSchema, ContentFormatSchema } from "./platforms.js";

export const ContentPillarSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string(),
  whyItWorks: z.string(),
  monetizationPaths: z.array(z.string()),
});
export type ContentPillar = z.infer<typeof ContentPillarSchema>;

export const NicheRecommendationSchema = z.object({
  niche: z.string(),
  audience: z.string(),
  rationale: z.string(),
  monetizationPotential: z.enum(["low", "medium", "high"]),
  repeatability: z.enum(["low", "medium", "high"]),
  visualPotential: z.enum(["low", "medium", "high"]),
  crossPlatformFit: z.enum(["low", "medium", "high"]),
  pillars: z.array(ContentPillarSchema),
});
export type NicheRecommendation = z.infer<typeof NicheRecommendationSchema>;

export const HookPatternSchema = z.object({
  style: z.enum([
    "curiosity_gap",
    "contrarian",
    "i_tried_x",
    "pov",
    "before_after",
    "mistake_avoidance",
    "ranking_list",
    "gen_z_direct_address",
    "soft_shock",
    "utility_first",
  ]),
  example: z.string(),
  whyItWorks: z.string(),
});
export type HookPattern = z.infer<typeof HookPatternSchema>;

export const HashtagClusterSchema = z.object({
  platform: PlatformSchema,
  hashtags: z.array(z.string()),
  theme: z.string(),
});
export type HashtagCluster = z.infer<typeof HashtagClusterSchema>;

export const CompetitorPatternSchema = z.object({
  platform: PlatformSchema,
  handleOrAccountType: z.string(),
  pattern: z.string(),
  estimatedEngagement: z.enum(["low", "medium", "high", "viral"]),
});
export type CompetitorPattern = z.infer<typeof CompetitorPatternSchema>;

export const PlatformOpportunitySchema = z.object({
  platform: PlatformSchema,
  opportunity: z.string(),
  formatRecommendation: ContentFormatSchema,
  confidence: z.enum(["low", "medium", "high"]),
});
export type PlatformOpportunity = z.infer<typeof PlatformOpportunitySchema>;

export const TrendBriefSchema = z.object({
  id: z.string(),
  generatedAt: z.string(),
  audience: z.string(),
  language: z.literal("en"),
  summary: z.string(),
  niche: NicheRecommendationSchema,
  platformOpportunities: z.array(PlatformOpportunitySchema),
  competitorPatterns: z.array(CompetitorPatternSchema),
  hashtagClusters: z.array(HashtagClusterSchema),
  hookPatterns: z.array(HookPatternSchema),
  sourcesUsed: z.array(z.string()),
});
export type TrendBrief = z.infer<typeof TrendBriefSchema>;

export const ContentIdeaSchema = z.object({
  id: z.string(),
  weekOf: z.string(),
  pillarId: z.string(),
  title: z.string(),
  angle: z.string(),
  targetPlatforms: z.array(PlatformSchema),
  desiredEmotion: z.string(),
  notes: z.string().default(""),
});
export type ContentIdea = z.infer<typeof ContentIdeaSchema>;

export const HookVariantSchema = z.object({
  platform: PlatformSchema,
  text: z.string(),
  style: HookPatternSchema.shape.style,
});
export type HookVariant = z.infer<typeof HookVariantSchema>;

export const HookSetSchema = z.object({
  contentIdeaId: z.string(),
  hooks: z.array(z.string()).min(1),
  bestHook: z.string(),
  bestHookRationale: z.string(),
  platformVariants: z.array(HookVariantSchema),
});
export type HookSet = z.infer<typeof HookSetSchema>;

export const CarouselSlideSchema = z.object({
  index: z.number().int().min(1),
  headline: z.string(),
  body: z.string(),
  visualNote: z.string(),
});
export type CarouselSlide = z.infer<typeof CarouselSlideSchema>;

export const PlatformContentDraftSchema = z.object({
  contentIdeaId: z.string(),
  platform: PlatformSchema,
  format: ContentFormatSchema,
  title: z.string(),
  hook: z.string(),
  script: z.string().default(""),
  caption: z.string(),
  carouselSlides: z.array(CarouselSlideSchema).optional(),
  threadTweets: z.array(z.string()).optional(),
  chapters: z.array(z.object({ time: z.string(), label: z.string() })).optional(),
  hashtags: z.array(z.string()),
  cta: z.string(),
  pinnedComment: z.string().optional(),
  monetizationCta: z.string().optional(),
  description: z.string().default(""),
});
export type PlatformContentDraft = z.infer<typeof PlatformContentDraftSchema>;

export const AssetPromptSchema = z.object({
  id: z.string(),
  purpose: z.enum(["thumbnail", "cover", "carousel_slide", "overlay", "background", "storyboard_frame"]),
  prompt: z.string(),
  aspectRatio: z.string(),
});
export type AssetPrompt = z.infer<typeof AssetPromptSchema>;

export const GeneratedAssetSchema = z.object({
  id: z.string(),
  promptId: z.string(),
  url: z.string(),
  localPath: z.string().optional(),
  provider: z.string(),
  isMock: z.boolean(),
});
export type GeneratedAsset = z.infer<typeof GeneratedAssetSchema>;

export const CarouselLayoutSchema = z.object({
  slideCount: z.number().int(),
  aspectRatio: z.string(),
  rules: z.array(z.string()),
});
export type CarouselLayout = z.infer<typeof CarouselLayoutSchema>;

export const ThumbnailBriefSchema = z.object({
  headline: z.string().max(40),
  visualFocus: z.string(),
  contrastNote: z.string(),
});
export type ThumbnailBrief = z.infer<typeof ThumbnailBriefSchema>;

export const VideoOverlayDirectionSchema = z.object({
  openHook: z.string(),
  kineticTextNotes: z.string(),
  pacingNotes: z.string(),
  colorTreatment: z.string(),
});
export type VideoOverlayDirection = z.infer<typeof VideoOverlayDirectionSchema>;

export const DesignBriefSchema = z.object({
  contentIdeaId: z.string(),
  platform: PlatformSchema,
  aestheticReference: z.literal("vibes.so"),
  palette: z.array(z.string()),
  typographyDirection: z.string(),
  layoutPrinciples: z.array(z.string()),
  motionDirection: z.string().optional(),
  assetPrompts: z.array(AssetPromptSchema),
  carouselLayout: CarouselLayoutSchema.optional(),
  thumbnailBrief: ThumbnailBriefSchema.optional(),
  videoOverlayDirection: VideoOverlayDirectionSchema.optional(),
});
export type DesignBrief = z.infer<typeof DesignBriefSchema>;
