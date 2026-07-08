import type { ContentPerformance, CreatorProfile, GrowthGoal, MetricsSnapshot } from "@prisma/client";
import { db } from "../db";
import type { AuditInput, AuditInputPost } from "../ai/types";
import { computeAllMetrics, type ComputedMetrics } from "./metrics";
import { computeTimelineProjection, type TimelineProjection } from "./projection";

/**
 * Assembles the audit input from stored data. Deterministic metrics are
 * computed here; the background job feeds the result to the AI provider
 * and merges scores (see inngest/functions/generate-audit.ts).
 */

export type AuditDataBundle = {
  profile: CreatorProfile;
  snapshot: MetricsSnapshot | null;
  topPosts: ContentPerformance[];
  bottomPosts: ContentPerformance[];
  goal: GrowthGoal | null;
  computed: ComputedMetrics;
};

export async function loadAuditData(creatorProfileId: string, growthGoalId?: string | null): Promise<AuditDataBundle> {
  const profile = await db.creatorProfile.findUniqueOrThrow({ where: { id: creatorProfileId } });
  const snapshot = await db.metricsSnapshot.findFirst({
    where: { creatorProfileId },
    orderBy: { recordedAt: "desc" },
  });
  const [topPosts, bottomPosts] = await Promise.all([
    db.contentPerformance.findMany({
      where: { creatorProfileId, isTopPerformer: true },
      orderBy: { reach: "desc" },
      take: 5,
    }),
    db.contentPerformance.findMany({
      where: { creatorProfileId, isBottomPerformer: true },
      orderBy: { reach: "asc" },
      take: 5,
    }),
  ]);
  const goal = growthGoalId
    ? await db.growthGoal.findFirst({ where: { id: growthGoalId, creatorProfileId } })
    : await db.growthGoal.findFirst({ where: { creatorProfileId }, orderBy: [{ priority: "asc" }, { createdAt: "desc" }] });

  const metricsInput = {
    followerCount: snapshot?.followerCount ?? profile.currentFollowerCount,
    followerCount30dAgo: snapshot?.followerCount30dAgo,
    followerCount90dAgo: snapshot?.followerCount90dAgo,
    avgReelReach: snapshot?.avgReelReach,
    avgLikes: snapshot?.avgLikes,
    avgComments: snapshot?.avgComments,
    avgShares: snapshot?.avgShares,
    avgSaves: snapshot?.avgSaves,
    postsPerWeek: snapshot?.postsPerWeek,
    reelsPerWeek: snapshot?.reelsPerWeek,
    profileVisits30d: snapshot?.profileVisits30d,
  };
  const computed = computeAllMetrics(metricsInput, {
    bio: profile.bio,
    primaryGoal: profile.primaryGoal,
    niche: profile.niche,
    nicheOther: profile.nicheOther,
  });

  return { profile, snapshot, topPosts, bottomPosts, goal, computed };
}

function toInputPost(p: ContentPerformance): AuditInputPost {
  return {
    contentType: p.contentType,
    postedAt: p.postedAt?.toISOString() ?? null,
    caption: p.caption,
    hook: p.hook,
    topicPillar: p.topicPillar,
    reach: p.reach,
    impressions: p.impressions,
    likes: p.likes,
    comments: p.comments,
    saves: p.saves,
    shares: p.shares,
    followerGain: p.followerGain,
  };
}

export function buildAuditInput(bundle: AuditDataBundle, auditType: "FREE_SCAN" | "FULL_AUDIT"): AuditInput {
  const { profile, snapshot, topPosts, bottomPosts, goal, computed } = bundle;
  return {
    creatorProfile: {
      handle: profile.handle,
      niche: profile.niche,
      primaryContentType: profile.primaryContentType,
      targetAudience: profile.targetAudience,
      brandVoice: profile.brandVoice,
      bio: profile.bio,
      currentFollowerCount: snapshot?.followerCount ?? profile.currentFollowerCount,
      monetisationStatus: profile.monetisationStatus,
      weeklyContentCapacity: profile.weeklyContentCapacity,
    },
    metrics: {
      followerCount: snapshot?.followerCount,
      followerCount30dAgo: snapshot?.followerCount30dAgo,
      followerCount90dAgo: snapshot?.followerCount90dAgo,
      avgReelReach: snapshot?.avgReelReach,
      avgPostReach: snapshot?.avgPostReach,
      avgStoryViews: snapshot?.avgStoryViews,
      avgLikes: snapshot?.avgLikes,
      avgComments: snapshot?.avgComments,
      avgShares: snapshot?.avgShares,
      avgSaves: snapshot?.avgSaves,
      postsPerWeek: snapshot?.postsPerWeek,
      reelsPerWeek: snapshot?.reelsPerWeek,
      carouselsPerWeek: snapshot?.carouselsPerWeek,
      storiesPerWeek: snapshot?.storiesPerWeek,
      profileVisits30d: snapshot?.profileVisits30d,
    },
    topPosts: topPosts.map(toInputPost),
    bottomPosts: bottomPosts.map(toInputPost),
    goal: goal
      ? {
          goalType: goal.goalType,
          currentValue: goal.currentValue,
          targetValue: goal.targetValue,
          targetDate: goal.targetDate?.toISOString() ?? null,
          preferredFormats: goal.preferredFormats,
          weeklyCapacity: goal.weeklyCapacity,
        }
      : null,
    computedMetrics: computed,
    auditType,
  };
}

export const GOAL_LABELS: Record<string, string> = {
  FOLLOWERS: "Reach follower count",
  ENGAGEMENT_RATE: "Increase engagement rate",
  AVERAGE_REEL_REACH: "Increase average Reel reach",
  PROFILE_VISITS: "Increase monthly profile visits",
  BRAND_DEAL_READINESS: "Increase brand deal readiness",
  CONTENT_CONSISTENCY: "Increase content consistency",
};

export function buildProjection(
  bundle: AuditDataBundle,
  scenarioAssumptions?: { conservative: string[]; realistic: string[]; aggressive: string[] },
): TimelineProjection | null {
  const { goal, snapshot, profile, computed } = bundle;
  if (!goal) return null;
  const label =
    goal.goalType === "FOLLOWERS"
      ? `Reach ${Math.round(goal.targetValue).toLocaleString("en-GB")} followers`
      : (GOAL_LABELS[goal.goalType] ?? goal.goalType);
  return computeTimelineProjection({
    goalType: goal.goalType,
    goalLabel: label,
    currentValue: goal.currentValue,
    targetValue: goal.targetValue,
    followerCount: snapshot?.followerCount ?? profile.currentFollowerCount,
    monthlyFollowerGrowth: computed.monthlyFollowerGrowth,
    followerCount30dAgo: snapshot?.followerCount30dAgo,
    followerCount90dAgo: snapshot?.followerCount90dAgo,
    consistencyScore: computed.consistencyScore,
    weeklyCapacity: goal.weeklyCapacity ?? profile.weeklyContentCapacity,
    assumptions: scenarioAssumptions,
  });
}
