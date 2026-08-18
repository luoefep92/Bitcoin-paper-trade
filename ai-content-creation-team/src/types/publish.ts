import { z } from "zod";
import { PlatformSchema } from "./platforms.js";

export const PublishResultSchema = z.object({
  contentId: z.string(),
  platform: PlatformSchema,
  success: z.boolean(),
  platformUrl: z.string().optional(),
  platformPostId: z.string().optional(),
  errorMessage: z.string().optional(),
  publishedAt: z.string(),
  isMock: z.boolean(),
});
export type PublishResult = z.infer<typeof PublishResultSchema>;
