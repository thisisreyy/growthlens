import { z } from "zod";

/**
 * Shared AI contracts. The audit engine computes deterministic metrics
 * first (see lib/audit) and asks the AI provider to interpret them into a
 * structured report; all provider output is validated against these
 * schemas before anything is persisted.
 */

// ---------- Input ----------

export type AuditInputPost = {
  contentType: string;
  postedAt?: string | null;
  caption?: string | null;
  hook?: string | null;
  topicPillar?: string | null;
  reach?: number | null;
  impressions?: number | null;
  likes?: number | null;
  comments?: number | null;
  saves?: number | null;
  shares?: number | null;
  followerGain?: number | null;
};

export type AuditInput = {
  creatorProfile: {
    handle: string;
    niche: string;
    primaryContentType?: string | null;
    targetAudience?: string | null;
    brandVoice?: string | null;
    bio?: string | null;
    currentFollowerCount?: number | null;
    monetisationStatus?: string | null;
    weeklyContentCapacity?: number | null;
  };
  metrics: {
    followerCount?: number | null;
    followerCount30dAgo?: number | null;
    followerCount90dAgo?: number | null;
    avgReelReach?: number | null;
    avgPostReach?: number | null;
    avgStoryViews?: number | null;
    avgLikes?: number | null;
    avgComments?: number | null;
    avgShares?: number | null;
    avgSaves?: number | null;
    postsPerWeek?: number | null;
    reelsPerWeek?: number | null;
    carouselsPerWeek?: number | null;
    storiesPerWeek?: number | null;
    profileVisits30d?: number | null;
  };
  topPosts: AuditInputPost[];
  bottomPosts: AuditInputPost[];
  goal: {
    goalType: string;
    currentValue: number;
    targetValue: number;
    targetDate?: string | null;
    preferredFormats: string[];
    weeklyCapacity?: number | null;
  } | null;
  computedMetrics: {
    engagementRate?: number;
    monthlyFollowerGrowth?: number;
    monthlyGrowthRate?: number;
    consistencyScore?: number;
    reelsPerformanceScore?: number;
    profileConversionScore?: number;
    engagementQualityScore?: number;
  };
  auditType: "FREE_SCAN" | "FULL_AUDIT";
};

// ---------- Output ----------

const score = z.number().int().min(0).max(100);

export const aiScoresSchema = z.object({
  overall: score,
  contentConsistency: score,
  engagementQuality: score,
  reelsPerformance: score,
  profileConversion: score,
  nicheClarity: score,
  monetisationReadiness: score,
});

export const bottleneckSchema = z.object({
  bottleneck: z.string(),
  evidence: z.string(),
  severity: z.enum(["low", "medium", "high"]),
  fix: z.string(),
});

export const contentPillarSchema = z.object({
  pillar: z.string(),
  rationale: z.string(),
  exampleIdeas: z.array(z.string()),
});

export const actionPlanDaySchema = z.object({
  day: z.number().int().min(1).max(14),
  task: z.string(),
  format: z.string(),
  example: z.string(),
  successMetric: z.string(),
});

export const reelScriptSchema = z.object({
  title: z.string(),
  hook: z.string(),
  script: z.string(),
  shotList: z.array(z.string()),
  caption: z.string(),
  cta: z.string(),
});

export const carouselOutlineSchema = z.object({
  title: z.string(),
  slides: z.array(z.string()),
  caption: z.string(),
});

export const contentExamplesSchema = z.object({
  hooks: z.array(z.string()),
  reelScripts: z.array(reelScriptSchema),
  carouselOutlines: z.array(carouselOutlineSchema),
  storyIdeas: z.array(z.string()),
});

export const aiStudioPromptsSchema = z.object({
  videoPrompts: z.array(z.string()),
  imagePrompts: z.array(z.string()),
  editingInstructions: z.array(z.string()),
});

export const auditAiOutputSchema = z.object({
  scores: aiScoresSchema,
  executiveSummary: z.string(),
  diagnosis: z.string(),
  strengths: z.array(z.string()),
  weaknesses: z.array(z.string()),
  bottlenecks: z.array(bottleneckSchema),
  topContentPatterns: z.array(z.string()),
  weakContentPatterns: z.array(z.string()),
  recommendedContentPillars: z.array(contentPillarSchema),
  scenarioAssumptions: z.object({
    conservative: z.array(z.string()),
    realistic: z.array(z.string()),
    aggressive: z.array(z.string()),
  }),
  actionPlan14Days: z.array(actionPlanDaySchema),
  contentExamples: contentExamplesSchema,
  aiStudioPrompts: aiStudioPromptsSchema,
  dataLimitations: z.array(z.string()),
  disclaimer: z.string(),
});

export type AuditAiOutput = z.infer<typeof auditAiOutputSchema>;

// ---------- Studio ----------

export type StudioAssetInput = {
  assetType: string;
  topic: string;
  goal?: string;
  tone?: string;
  format?: string;
  platform?: string;
  creatorProfile: {
    handle: string;
    niche: string;
    targetAudience?: string | null;
    brandVoice?: string | null;
    currentFollowerCount?: number | null;
  };
  auditContext?: {
    diagnosis?: string | null;
    recommendedPillars?: unknown;
  };
};

export const studioOutputSchema = z.object({
  title: z.string(),
  primary: z.string().describe("The main asset content, ready to use"),
  variations: z.array(z.string()).describe("Alternative versions or component items"),
  usageTips: z.array(z.string()),
});

export type StudioOutput = z.infer<typeof studioOutputSchema>;

// ---------- Provider interface ----------

export interface AIProvider {
  readonly name: string;
  generateAudit(input: AuditInput): Promise<AuditAiOutput>;
  generateStudioAsset(input: StudioAssetInput): Promise<StudioOutput>;
}
