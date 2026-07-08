import { describe, expect, it } from "vitest";
import {
  computeAllMetrics,
  computeConsistencyScore,
  computeEngagementRate,
  computeEngagementQualityScore,
  computeMonthlyGrowth,
  computeProfileConversionScore,
  computeReelsPerformanceScore,
  mergeScores,
} from "../metrics";

describe("computeEngagementRate", () => {
  it("uses reach as the denominator when available", () => {
    const rate = computeEngagementRate({
      avgLikes: 210,
      avgComments: 14,
      avgSaves: 22,
      avgShares: 9,
      avgReelReach: 3100,
      followerCount: 2400,
    });
    expect(rate).toBeCloseTo((210 + 14 + 22 + 9) / 3100);
  });

  it("falls back to follower count when reach is missing", () => {
    const rate = computeEngagementRate({ avgLikes: 100, followerCount: 2000 });
    expect(rate).toBeCloseTo(0.05);
  });

  it("returns undefined without interactions or denominator", () => {
    expect(computeEngagementRate({})).toBeUndefined();
    expect(computeEngagementRate({ avgLikes: 10 })).toBeUndefined();
  });
});

describe("computeMonthlyGrowth", () => {
  it("prefers the 30-day figure", () => {
    const g = computeMonthlyGrowth({ followerCount: 2400, followerCount30dAgo: 2220, followerCount90dAgo: 1900 });
    expect(g.monthlyFollowerGrowth).toBe(180);
    expect(g.monthlyGrowthRate).toBeCloseTo(180 / 2220);
  });

  it("derives a monthly figure from 90-day data when 30-day is missing", () => {
    const g = computeMonthlyGrowth({ followerCount: 2400, followerCount90dAgo: 1900 });
    expect(g.monthlyFollowerGrowth).toBe(Math.round(500 / 3));
  });

  it("returns nothing without a current follower count", () => {
    expect(computeMonthlyGrowth({ followerCount30dAgo: 100 })).toEqual({});
  });
});

describe("computeConsistencyScore (brief banding)", () => {
  it.each([
    [0, 0],
    [0.5, 15],
    [1, 30],
    [2, 30],
    [3, 60],
    [4, 60],
    [5, 80],
    [7, 80],
    [8, 90],
    [12, 90],
  ])("%s posts/week -> %s", (posts, expected) => {
    expect(computeConsistencyScore(posts)).toBe(expected);
  });

  it("returns undefined when unknown", () => {
    expect(computeConsistencyScore(undefined)).toBeUndefined();
  });
});

describe("computeReelsPerformanceScore", () => {
  it("scores strong reach, saves and cadence highly", () => {
    const score = computeReelsPerformanceScore({
      avgReelReach: 9000,
      followerCount: 2000,
      avgSaves: 200,
      avgShares: 100,
      reelsPerWeek: 5,
    });
    expect(score).toBeGreaterThanOrEqual(90);
  });

  it("stays in 0..100", () => {
    const score = computeReelsPerformanceScore({
      avgReelReach: 1_000_000,
      followerCount: 100,
      avgSaves: 1_000_000,
      avgShares: 1_000_000,
      reelsPerWeek: 100,
    });
    expect(score).toBeLessThanOrEqual(100);
  });

  it("is undefined without reach or followers", () => {
    expect(computeReelsPerformanceScore({ avgReelReach: 100 })).toBeUndefined();
    expect(computeReelsPerformanceScore({ followerCount: 100 })).toBeUndefined();
  });
});

describe("computeProfileConversionScore", () => {
  it("rewards a bio with a call to action", () => {
    const withCta = computeProfileConversionScore(
      { bio: "Weekly student budgeting tips - follow for more, free guide at the link", niche: "STUDENT_LIFE", primaryGoal: "10k" },
      {},
    );
    const withoutCta = computeProfileConversionScore(
      { bio: "I post things sometimes", niche: "STUDENT_LIFE", primaryGoal: "10k" },
      {},
    );
    expect(withCta).toBeGreaterThan(withoutCta!);
  });

  it("uses visit-to-follow conversion when data exists", () => {
    const score = computeProfileConversionScore(
      { bio: "Budget tips - follow along", niche: "STUDENT_LIFE" },
      { followerCount: 2400, followerCount30dAgo: 2100, profileVisits30d: 2000 },
    );
    expect(score).toBeGreaterThan(50);
  });

  it("is undefined with no signals at all", () => {
    expect(computeProfileConversionScore({}, {})).toBeUndefined();
  });
});

describe("computeEngagementQualityScore", () => {
  it("bands engagement rates", () => {
    expect(computeEngagementQualityScore({ avgLikes: 120, avgReelReach: 1000 })).toBe(95);
    expect(computeEngagementQualityScore({ avgLikes: 10, avgReelReach: 1000 })).toBe(25);
  });
});

describe("mergeScores", () => {
  it("prefers deterministic scores and computes overall itself", () => {
    const merged = mergeScores(
      { consistencyScore: 80, engagementQualityScore: 70, reelsPerformanceScore: 60, profileConversionScore: 50 },
      {
        overall: 5, // AI overall is ignored
        contentConsistency: 10,
        engagementQuality: 10,
        reelsPerformance: 10,
        profileConversion: 10,
        nicheClarity: 55,
        monetisationReadiness: 40,
      },
    );
    expect(merged.contentConsistency).toBe(80);
    expect(merged.engagementQuality).toBe(70);
    expect(merged.reelsPerformance).toBe(60);
    expect(merged.profileConversion).toBe(50);
    expect(merged.nicheClarity).toBe(55);
    expect(merged.overall).toBe(
      Math.round(80 * 0.2 + 70 * 0.2 + 60 * 0.2 + 50 * 0.15 + 55 * 0.15 + 40 * 0.1),
    );
  });

  it("falls back to AI scores where deterministic data is missing", () => {
    const merged = mergeScores({}, {
      overall: 50,
      contentConsistency: 42,
      engagementQuality: 43,
      reelsPerformance: 44,
      profileConversion: 45,
      nicheClarity: 46,
      monetisationReadiness: 47,
    });
    expect(merged.contentConsistency).toBe(42);
    expect(merged.profileConversion).toBe(45);
  });

  it("clamps out-of-range AI values", () => {
    const merged = mergeScores({}, {
      overall: 50,
      contentConsistency: 400,
      engagementQuality: -10,
      reelsPerformance: 50,
      profileConversion: 50,
      nicheClarity: 50,
      monetisationReadiness: 50,
    });
    expect(merged.contentConsistency).toBe(100);
    expect(merged.engagementQuality).toBe(0);
  });
});

describe("computeAllMetrics", () => {
  it("assembles the full set", () => {
    const all = computeAllMetrics(
      {
        followerCount: 2400,
        followerCount30dAgo: 2220,
        avgReelReach: 3100,
        avgLikes: 210,
        avgComments: 14,
        avgSaves: 22,
        avgShares: 9,
        postsPerWeek: 3,
        reelsPerWeek: 2,
        profileVisits30d: 1900,
      },
      { bio: "Uni life - follow for weekly tips", niche: "STUDENT_LIFE", primaryGoal: "10k followers" },
    );
    expect(all.engagementRate).toBeGreaterThan(0);
    expect(all.monthlyFollowerGrowth).toBe(180);
    expect(all.consistencyScore).toBe(60);
    expect(all.reelsPerformanceScore).toBeGreaterThan(0);
    expect(all.profileConversionScore).toBeGreaterThan(0);
  });
});
