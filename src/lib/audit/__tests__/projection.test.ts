import { describe, expect, it } from "vitest";
import { computeTimelineProjection, PROJECTION_DISCLAIMER } from "../projection";

const base = {
  goalType: "FOLLOWERS",
  goalLabel: "Reach 10,000 followers",
  currentValue: 2400,
  targetValue: 10000,
  followerCount: 2400,
  monthlyFollowerGrowth: 180,
  followerCount30dAgo: 2220,
  consistencyScore: 60,
  weeklyCapacity: 6,
};

describe("computeTimelineProjection — follower goals", () => {
  it("orders scenarios: aggressive >= realistic >= conservative >= current", () => {
    const p = computeTimelineProjection(base);
    expect(p.aggressive.monthlyGain).toBeGreaterThanOrEqual(p.realistic.monthlyGain);
    expect(p.realistic.monthlyGain).toBeGreaterThanOrEqual(p.conservative.monthlyGain);
    expect(p.conservative.monthlyGain).toBeGreaterThanOrEqual(p.currentPace.monthlyGain);
  });

  it("estimates months from the gap", () => {
    const p = computeTimelineProjection(base);
    expect(p.gap).toBe(7600);
    expect(p.currentPace.estimatedMonths).toBe(Math.ceil(7600 / 180));
    expect(p.realistic.estimatedMonths).toBe(Math.ceil(7600 / p.realistic.monthlyGain));
  });

  it("returns null months when there is no current growth", () => {
    const p = computeTimelineProjection({ ...base, monthlyFollowerGrowth: 0 });
    expect(p.currentPace.estimatedMonths).toBeNull();
    // Improvement scenarios still produce a usable plan via the base floor.
    expect(p.realistic.monthlyGain).toBeGreaterThan(0);
  });

  it("caps estimates at 60 months", () => {
    const p = computeTimelineProjection({
      ...base,
      currentValue: 100,
      followerCount: 100,
      targetValue: 1_000_000,
      monthlyFollowerGrowth: 5,
    });
    expect(p.currentPace.estimatedMonths).toBeLessThanOrEqual(60);
  });

  it("gives poor consistency more upside headroom", () => {
    const inconsistent = computeTimelineProjection({ ...base, consistencyScore: 10 });
    const consistent = computeTimelineProjection({ ...base, consistencyScore: 90 });
    expect(inconsistent.aggressive.monthlyGain).toBeGreaterThan(consistent.aggressive.monthlyGain);
  });

  it("always carries the disclaimer", () => {
    const p = computeTimelineProjection(base);
    expect(p.disclaimer).toBe(PROJECTION_DISCLAIMER);
    expect(p.disclaimer).toMatch(/not guaranteed/i);
  });

  it("uses supplied assumptions when present", () => {
    const p = computeTimelineProjection({
      ...base,
      assumptions: { realistic: ["5 Reels/week", "2 carousels/week"] },
    });
    expect(p.realistic.assumptions).toEqual(["5 Reels/week", "2 carousels/week"]);
    expect(p.conservative.assumptions.length).toBeGreaterThan(0);
  });
});

describe("computeTimelineProjection — non-follower goals", () => {
  it("expresses scenarios as gap closure horizons with low confidence", () => {
    const p = computeTimelineProjection({
      goalType: "ENGAGEMENT_RATE",
      goalLabel: "Increase engagement rate",
      currentValue: 3,
      targetValue: 6,
    });
    expect(p.confidence).toBe("low");
    expect(p.currentPace.estimatedMonths).toBeNull();
    expect(p.conservative.estimatedMonths).toBe(9);
    expect(p.realistic.estimatedMonths).toBe(6);
    expect(p.aggressive.estimatedMonths).toBe(3);
  });

  it("handles an already-met goal", () => {
    const p = computeTimelineProjection({
      goalType: "PROFILE_VISITS",
      goalLabel: "Increase profile visits",
      currentValue: 500,
      targetValue: 400,
    });
    expect(p.gap).toBe(0);
    expect(p.realistic.estimatedMonths).toBe(0);
  });
});
