import { z } from "zod";
import { PlatformSchema } from "./platforms.js";

export const ContentScoreSchema = z.object({
  contentIdeaId: z.string(),
  platform: PlatformSchema,
  hookStrength: z.number().min(0).max(10),
  platformFit: z.number().min(0).max(10),
  clarity: z.number().min(0).max(10),
  shareability: z.number().min(0).max(10),
  saveability: z.number().min(0).max(10),
  commentPotential: z.number().min(0).max(10),
  monetizationPotential: z.number().min(0).max(10),
  brandFit: z.number().min(0).max(10),
  visualPotential: z.number().min(0).max(10),
  overall: z.number().min(0).max(10),
  notes: z.string().default(""),
});
export type ContentScore = z.infer<typeof ContentScoreSchema>;

export const PerformanceMetricSchema = z.object({
  contentId: z.string(),
  platform: PlatformSchema,
  collectedAt: z.string(),
  views: z.number().default(0),
  impressions: z.number().default(0),
  watchTimeSeconds: z.number().default(0),
  completionRate: z.number().min(0).max(1).default(0),
  likes: z.number().default(0),
  comments: z.number().default(0),
  shares: z.number().default(0),
  saves: z.number().default(0),
  clicks: z.number().default(0),
  follows: z.number().default(0),
  revenue: z.number().optional(),
  leads: z.number().optional(),
});
export type PerformanceMetric = z.infer<typeof PerformanceMetricSchema>;

export const PerformanceReportSchema = z.object({
  contentId: z.string(),
  platform: PlatformSchema,
  metric: PerformanceMetricSchema,
  scoreAtPublish: ContentScoreSchema.optional(),
  summary: z.string(),
});
export type PerformanceReport = z.infer<typeof PerformanceReportSchema>;

export const LearningInsightSchema = z.object({
  id: z.string(),
  generatedAt: z.string(),
  insight: z.string(),
  evidence: z.string(),
  recommendedAction: z.string(),
  confidence: z.enum(["low", "medium", "high"]),
});
export type LearningInsight = z.infer<typeof LearningInsightSchema>;

export const WeeklyReportSchema = z.object({
  weekOf: z.string(),
  generatedAt: z.string(),
  totalPublished: z.number(),
  totalApproved: z.number(),
  totalFailed: z.number(),
  topContent: z.array(
    z.object({ contentId: z.string(), platform: PlatformSchema, highlight: z.string() })
  ),
  insights: z.array(LearningInsightSchema),
  nextWeekRecommendations: z.array(z.string()),
});
export type WeeklyReport = z.infer<typeof WeeklyReportSchema>;
