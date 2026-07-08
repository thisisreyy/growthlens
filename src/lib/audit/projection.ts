/**
 * Timeline projection (build brief §17). Deterministic - the AI supplies
 * scenario assumptions text, but every number here is computed from data.
 * Projections never promise growth; the disclaimer travels with the output.
 */

export const PROJECTION_DISCLAIMER =
  "These projections are estimates based on supplied data and assumed behaviour changes. Growth is not guaranteed.";

export type ProjectionScenario = {
  monthlyGain: number;
  estimatedMonths: number | null;
  assumptions: string[];
};

export type TimelineProjection = {
  goal: string;
  goalType: string;
  currentValue: number;
  targetValue: number;
  gap: number;
  currentPace: ProjectionScenario;
  conservative: ProjectionScenario;
  realistic: ProjectionScenario;
  aggressive: ProjectionScenario;
  confidence: "low" | "medium" | "high";
  disclaimer: string;
};

export type ProjectionInput = {
  goalType: string;
  goalLabel: string;
  currentValue: number;
  targetValue: number;
  followerCount?: number | null;
  monthlyFollowerGrowth?: number;
  followerCount30dAgo?: number | null;
  followerCount90dAgo?: number | null;
  consistencyScore?: number;
  weeklyCapacity?: number | null;
  assumptions?: {
    conservative?: string[];
    realistic?: string[];
    aggressive?: string[];
  };
};

const MAX_MONTHS = 60;

function months(gap: number, monthlyGain: number): number | null {
  if (monthlyGain <= 0) return null;
  return Math.min(Math.ceil(gap / monthlyGain), MAX_MONTHS);
}

const DEFAULT_ASSUMPTIONS = {
  conservative: ["improve posting consistency", "slightly stronger hooks"],
  realistic: ["consistent weekly Reel cadence", "weekly hook testing", "profile optimised for conversion"],
  aggressive: ["near-daily posting", "collaborations", "capitalising on breakout posts"],
};

export function computeTimelineProjection(input: ProjectionInput): TimelineProjection {
  const gap = Math.max(input.targetValue - input.currentValue, 0);
  const assumptions = {
    conservative: input.assumptions?.conservative?.length
      ? input.assumptions.conservative
      : DEFAULT_ASSUMPTIONS.conservative,
    realistic: input.assumptions?.realistic?.length
      ? input.assumptions.realistic
      : DEFAULT_ASSUMPTIONS.realistic,
    aggressive: input.assumptions?.aggressive?.length
      ? input.assumptions.aggressive
      : DEFAULT_ASSUMPTIONS.aggressive,
  };

  if (input.goalType === "FOLLOWERS") {
    const currentGain = Math.max(input.monthlyFollowerGrowth ?? 0, 0);
    const followers = input.followerCount ?? input.currentValue;

    // Base pace for improvement scenarios: never below 1% of the audience
    // per month (or 20 followers) so tiny accounts still get a usable plan.
    const base = Math.max(currentGain, Math.round(followers * 0.01), 20);

    // Headroom: the worse today's consistency, the more upside a behaviour
    // change can unlock. 0 (already consistent) .. 1 (posting nothing).
    const consistency = input.consistencyScore ?? 40;
    const headroom = Math.max(0, Math.min(1, (90 - consistency) / 90));

    // Capacity factor: someone able to make 6+ pieces a week can push the
    // upper scenarios harder than someone with capacity for 2.
    const capacity = input.weeklyCapacity ?? 4;
    const capacityFactor = Math.max(0.6, Math.min(1.3, capacity / 5));

    const conservativeGain = Math.round(base * 1.8);
    const realisticGain = Math.round(base * (3 + headroom * 1.5) * capacityFactor);
    const aggressiveGain = Math.round(base * (6 + headroom * 3) * capacityFactor);

    const hasRecentData = input.followerCount30dAgo != null;
    const hasLongData = input.followerCount90dAgo != null;
    const confidence: TimelineProjection["confidence"] =
      hasRecentData && hasLongData ? "medium" : hasRecentData || hasLongData ? "medium" : "low";

    return {
      goal: input.goalLabel,
      goalType: input.goalType,
      currentValue: input.currentValue,
      targetValue: input.targetValue,
      gap,
      currentPace: {
        monthlyGain: currentGain,
        estimatedMonths: months(gap, currentGain),
        assumptions: ["no change to current behaviour"],
      },
      conservative: {
        monthlyGain: conservativeGain,
        estimatedMonths: months(gap, conservativeGain),
        assumptions: assumptions.conservative,
      },
      realistic: {
        monthlyGain: realisticGain,
        estimatedMonths: months(gap, realisticGain),
        assumptions: assumptions.realistic,
      },
      aggressive: {
        monthlyGain: aggressiveGain,
        estimatedMonths: months(gap, aggressiveGain),
        assumptions: assumptions.aggressive,
      },
      confidence,
      disclaimer: PROJECTION_DISCLAIMER,
    };
  }

  // Non-follower goals: we rarely have a measured month-on-month pace, so
  // scenarios are expressed as gap closure over effort horizons.
  const scenario = (monthsToClose: number, list: string[]): ProjectionScenario => ({
    monthlyGain: Math.round((gap / monthsToClose) * 100) / 100,
    estimatedMonths: gap > 0 ? monthsToClose : 0,
    assumptions: list,
  });

  return {
    goal: input.goalLabel,
    goalType: input.goalType,
    currentValue: input.currentValue,
    targetValue: input.targetValue,
    gap,
    currentPace: {
      monthlyGain: 0,
      estimatedMonths: null,
      assumptions: ["no measured month-on-month pace for this goal type"],
    },
    conservative: scenario(9, assumptions.conservative),
    realistic: scenario(6, assumptions.realistic),
    aggressive: scenario(3, assumptions.aggressive),
    confidence: "low",
    disclaimer: PROJECTION_DISCLAIMER,
  };
}
