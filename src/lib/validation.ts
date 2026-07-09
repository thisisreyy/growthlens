import { z } from "zod";

/**
 * Zod schemas for every request body. Enums are declared as string literals
 * (matching the Prisma enums) so client components can import these without
 * pulling in the Prisma client.
 */

export const nicheEnum = z.enum([
  "FASHION",
  "BEAUTY",
  "FITNESS",
  "FOOD",
  "LIFESTYLE",
  "TRAVEL",
  "EDUCATION",
  "BUSINESS",
  "TECH",
  "MUSIC",
  "COMEDY",
  "STUDENT_LIFE",
  "UGC",
  "OTHER",
]);

export const contentTypeEnum = z.enum(["REEL", "CAROUSEL", "STATIC_POST", "STORY"]);

export const goalTypeEnum = z.enum([
  "FOLLOWERS",
  "ENGAGEMENT_RATE",
  "AVERAGE_REEL_REACH",
  "PROFILE_VISITS",
  "BRAND_DEAL_READINESS",
  "CONTENT_CONSISTENCY",
]);

export const auditTypeEnum = z.enum(["FREE_SCAN", "FULL_AUDIT"]);

export const studioAssetTypeEnum = z.enum([
  "REEL_HOOKS",
  "REEL_SCRIPT",
  "SHOT_LIST",
  "CAPTION",
  "CAROUSEL_OUTLINE",
  "STORY_IDEAS",
  "THUMBNAIL_TEXT",
  "VOICEOVER",
  "IMAGE_PROMPT",
  "VIDEO_PROMPT",
  "EDITING_INSTRUCTIONS",
]);

const handle = z
  .string()
  .min(1, "Handle is required")
  .max(30, "Instagram handles are at most 30 characters")
  .regex(/^[a-zA-Z0-9._]+$/, "Handles may only contain letters, numbers, dots and underscores");

const shortText = z.string().max(200);
const mediumText = z.string().max(2000);
const count = z.number().int().min(0).max(2_000_000_000);
const frequency = z.number().min(0).max(200);

// ---------- Auth ----------

export const registerSchema = z.object({
  email: z.string().email().max(254),
  password: z.string().min(8, "Password must be at least 8 characters").max(128),
  name: shortText.optional(),
});

// ---------- Creator profiles ----------

export const createCreatorProfileSchema = z.object({
  handle,
  displayName: shortText.optional(),
  niche: nicheEnum,
  nicheOther: shortText.optional(),
  primaryContentType: contentTypeEnum.optional(),
  location: shortText.optional(),
  targetAudience: mediumText.optional(),
  brandVoice: shortText.optional(),
  bio: mediumText.optional(),
  currentFollowerCount: count.optional(),
  monetisationStatus: shortText.optional(),
  primaryGoal: mediumText.optional(),
  weeklyContentCapacity: z.number().int().min(0).max(100).optional(),
  competitorHandles: z.array(handle).max(10).optional(),
  profileScreenshotUrl: z.string().url().max(2048).optional(),
});

export const updateCreatorProfileSchema = createCreatorProfileSchema.partial();

// ---------- Metrics ----------

export const createMetricsSnapshotSchema = z.object({
  followerCount: count.optional(),
  followerCount30dAgo: count.optional(),
  followerCount90dAgo: count.optional(),
  avgReelReach: count.optional(),
  avgPostReach: count.optional(),
  avgStoryViews: count.optional(),
  avgLikes: count.optional(),
  avgComments: count.optional(),
  avgShares: count.optional(),
  avgSaves: count.optional(),
  postsPerWeek: frequency.optional(),
  reelsPerWeek: frequency.optional(),
  carouselsPerWeek: frequency.optional(),
  storiesPerWeek: frequency.optional(),
  profileVisits30d: count.optional(),
  websiteClicks30d: count.optional(),
  accountsReached30d: count.optional(),
  accountsEngaged30d: count.optional(),
});

// ---------- Content performance ----------

export const createContentPerformanceSchema = z.object({
  contentType: contentTypeEnum,
  postedAt: z.coerce.date().optional(),
  caption: mediumText.optional(),
  hook: shortText.optional(),
  topicPillar: shortText.optional(),
  reach: count.optional(),
  impressions: count.optional(),
  likes: count.optional(),
  comments: count.optional(),
  saves: count.optional(),
  shares: count.optional(),
  watchTimeSeconds: count.optional(),
  avgViewDurationSeconds: z.number().min(0).max(86_400).optional(),
  followerGain: z.number().int().min(-1_000_000).max(10_000_000).optional(),
  screenshotUrl: z.string().url().max(2048).optional(),
  permalink: z.string().url().max(2048).optional(),
  isTopPerformer: z.boolean().optional(),
  isBottomPerformer: z.boolean().optional(),
});

export const updateContentPerformanceSchema = createContentPerformanceSchema.partial();

// ---------- Goals ----------

const goalBase = z.object({
  goalType: goalTypeEnum,
  currentValue: z.number().min(0),
  targetValue: z.number().min(0),
  targetDate: z.coerce.date().optional(),
  priority: z.number().int().min(1).max(5).optional(),
  weeklyCapacity: z.number().int().min(0).max(100).optional(),
  preferredFormats: z.array(contentTypeEnum).max(4).optional(),
});

export const createGrowthGoalSchema = goalBase.refine((g) => g.targetValue > g.currentValue, {
  message: "Target value must be greater than the current value for a growth goal.",
  path: ["targetValue"],
});

export const updateGrowthGoalSchema = goalBase.partial().refine(
  (g) => g.targetValue === undefined || g.currentValue === undefined || g.targetValue > g.currentValue,
  {
    message: "Target value must be greater than the current value for a growth goal.",
    path: ["targetValue"],
  },
);

// ---------- Audits ----------

export const generateAuditSchema = z.object({
  growthGoalId: z.string().min(1).max(64).optional(),
  auditType: auditTypeEnum.default("FULL_AUDIT"),
});

// ---------- Studio ----------

export const studioGenerateSchema = z.object({
  creatorProfileId: z.string().min(1).max(64),
  auditReportId: z.string().min(1).max(64).optional(),
  assetType: studioAssetTypeEnum,
  topic: z.string().min(1).max(300),
  goal: z.string().max(300).optional(),
  tone: z.string().max(200).optional(),
  format: contentTypeEnum.optional(),
  platform: z.string().max(50).optional(),
});

// ---------- Files ----------

export const presignSchema = z.object({
  fileName: z.string().min(1).max(200),
  contentType: z.enum(["image/png", "image/jpeg", "application/pdf", "text/csv"]),
  sizeBytes: z
    .number()
    .int()
    .min(1)
    .max(10 * 1024 * 1024, "Files are limited to 10 MB"),
  purpose: z.enum(["PROFILE_SCREENSHOT", "INSIGHTS_SCREENSHOT", "POST_SCREENSHOT"]),
  creatorProfileId: z.string().min(1).max(64).optional(),
});

// ---------- Billing ----------

export const checkoutSchema = z.object({
  productKey: z.enum(["FULL_AUDIT", "STRATEGY", "MONTHLY_PRO"]),
});

// ---------- Social ----------

export const instagramSyncSchema = z.object({
  creatorProfileId: z.string().min(1),
});

export type CreateCreatorProfileInput = z.infer<typeof createCreatorProfileSchema>;
export type CreateMetricsSnapshotInput = z.infer<typeof createMetricsSnapshotSchema>;
export type CreateContentPerformanceInput = z.infer<typeof createContentPerformanceSchema>;
export type CreateGrowthGoalInput = z.infer<typeof createGrowthGoalSchema>;
export type StudioGenerateInput = z.infer<typeof studioGenerateSchema>;
