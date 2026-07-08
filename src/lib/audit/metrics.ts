/**
 * Deterministic audit metrics (build brief §16). These are computed before
 * the AI is called; the AI interprets them but does not invent them.
 * All scores are integers 0 to 100; undefined means "not enough data".
 */

export type MetricsInput = {
  followerCount?: number | null;
  followerCount30dAgo?: number | null;
  followerCount90dAgo?: number | null;
  avgReelReach?: number | null;
  avgLikes?: number | null;
  avgComments?: number | null;
  avgShares?: number | null;
  avgSaves?: number | null;
  postsPerWeek?: number | null;
  reelsPerWeek?: number | null;
  profileVisits30d?: number | null;
};

export type ProfileSignals = {
  bio?: string | null;
  primaryGoal?: string | null;
  niche?: string | null;
  nicheOther?: string | null;
};

export type ComputedMetrics = {
  engagementRate?: number;
  monthlyFollowerGrowth?: number;
  monthlyGrowthRate?: number;
  consistencyScore?: number;
  reelsPerformanceScore?: number;
  profileConversionScore?: number;
  engagementQualityScore?: number;
};

const present = (n: number | null | undefined): n is number => typeof n === "number" && !Number.isNaN(n);

export function computeEngagementRate(m: MetricsInput): number | undefined {
  const interactions =
    (m.avgLikes ?? 0) + (m.avgComments ?? 0) + (m.avgSaves ?? 0) + (m.avgShares ?? 0);
  if (interactions <= 0) return undefined;
  const denominator = present(m.avgReelReach) && m.avgReelReach > 0 ? m.avgReelReach : m.followerCount;
  if (!present(denominator) || denominator <= 0) return undefined;
  return interactions / denominator;
}

export function computeMonthlyGrowth(m: MetricsInput): {
  monthlyFollowerGrowth?: number;
  monthlyGrowthRate?: number;
} {
  if (!present(m.followerCount)) return {};
  if (present(m.followerCount30dAgo) && m.followerCount30dAgo > 0) {
    const gain = m.followerCount - m.followerCount30dAgo;
    return { monthlyFollowerGrowth: gain, monthlyGrowthRate: gain / m.followerCount30dAgo };
  }
  if (present(m.followerCount90dAgo) && m.followerCount90dAgo > 0) {
    const gain = Math.round((m.followerCount - m.followerCount90dAgo) / 3);
    return { monthlyFollowerGrowth: gain, monthlyGrowthRate: gain / m.followerCount90dAgo };
  }
  return {};
}

/** Posting consistency banding from the brief. */
export function computeConsistencyScore(postsPerWeek: number | null | undefined): number | undefined {
  if (!present(postsPerWeek)) return undefined;
  if (postsPerWeek <= 0) return 0;
  if (postsPerWeek < 1) return 15;
  if (postsPerWeek < 3) return 30;
  if (postsPerWeek < 5) return 60;
  if (postsPerWeek < 8) return 80;
  return 90;
}

/**
 * Reels performance blends reach relative to audience size (40), save/share
 * quality (30) and Reel cadence (30).
 */
export function computeReelsPerformanceScore(m: MetricsInput): number | undefined {
  if (!present(m.avgReelReach) || !present(m.followerCount) || m.followerCount <= 0) {
    return undefined;
  }
  const reachRatio = m.avgReelReach / m.followerCount;
  const reachComponent = Math.min(reachRatio / 3, 1) * 40; // 3x follower reach = full marks

  const saveShare = (m.avgSaves ?? 0) + (m.avgShares ?? 0);
  const saveShareRate = m.avgReelReach > 0 ? saveShare / m.avgReelReach : 0;
  const qualityComponent = Math.min(saveShareRate / 0.03, 1) * 30; // 3% save+share of reach = full marks

  const cadenceComponent = Math.min((m.reelsPerWeek ?? 0) / 4, 1) * 30; // 4 Reels/week = full marks

  return Math.round(reachComponent + qualityComponent + cadenceComponent);
}

const CTA_PATTERN = /\b(link|dm|shop|follow|save|comment|download|join|subscribe|book|sign.?up|free|grab)\b/i;

/**
 * Profile conversion from available signals: bio presence and quality,
 * call-to-action, stated goal, and (when supplied) visit→follow conversion.
 */
export function computeProfileConversionScore(
  profile: ProfileSignals,
  m: MetricsInput,
): number | undefined {
  const bio = profile.bio?.trim() ?? "";
  if (!bio && !present(m.profileVisits30d)) return undefined;

  let scoreValue = 0;
  if (bio.length > 0) scoreValue += 20;
  if (bio.length >= 40) scoreValue += 10;
  if (CTA_PATTERN.test(bio)) scoreValue += 20;
  if (profile.niche && profile.niche !== "OTHER") scoreValue += 10;
  else if (profile.nicheOther) scoreValue += 5;
  if (profile.primaryGoal) scoreValue += 10;

  const { monthlyFollowerGrowth } = computeMonthlyGrowth(m);
  if (present(m.profileVisits30d) && m.profileVisits30d > 0 && present(monthlyFollowerGrowth)) {
    const conversion = Math.max(monthlyFollowerGrowth, 0) / m.profileVisits30d;
    // ~15% visit→follow conversion is excellent for a small account.
    scoreValue += Math.min(conversion / 0.15, 1) * 30;
  } else {
    // No conversion data: partial credit so the ceiling reflects uncertainty.
    scoreValue += 10;
  }
  return Math.round(Math.min(scoreValue, 100));
}

export function computeEngagementQualityScore(m: MetricsInput): number | undefined {
  const er = computeEngagementRate(m);
  if (er === undefined) return undefined;
  // Benchmarks relative to reach-based engagement.
  if (er >= 0.12) return 95;
  if (er >= 0.08) return 85;
  if (er >= 0.05) return 70;
  if (er >= 0.03) return 55;
  if (er >= 0.015) return 40;
  if (er > 0.005) return 25;
  return 10;
}

export function computeAllMetrics(m: MetricsInput, profile: ProfileSignals): ComputedMetrics {
  const { monthlyFollowerGrowth, monthlyGrowthRate } = computeMonthlyGrowth(m);
  return {
    engagementRate: computeEngagementRate(m),
    monthlyFollowerGrowth,
    monthlyGrowthRate,
    consistencyScore: computeConsistencyScore(m.postsPerWeek),
    reelsPerformanceScore: computeReelsPerformanceScore(m),
    profileConversionScore: computeProfileConversionScore(profile, m),
    engagementQualityScore: computeEngagementQualityScore(m),
  };
}

export type FinalScores = {
  overall: number;
  contentConsistency: number;
  engagementQuality: number;
  reelsPerformance: number;
  profileConversion: number;
  nicheClarity: number;
  monetisationReadiness: number;
};

/**
 * Deterministic scores win where we could compute them; AI fills the gaps
 * (niche clarity and monetisation readiness are inherently qualitative).
 * The overall score is always computed here, never taken from the AI.
 */
export function mergeScores(
  computed: ComputedMetrics,
  ai: {
    overall: number;
    contentConsistency: number;
    engagementQuality: number;
    reelsPerformance: number;
    profileConversion: number;
    nicheClarity: number;
    monetisationReadiness: number;
  },
): FinalScores {
  const clamp = (n: number) => Math.max(0, Math.min(100, Math.round(n)));
  const contentConsistency = clamp(computed.consistencyScore ?? ai.contentConsistency);
  const engagementQuality = clamp(computed.engagementQualityScore ?? ai.engagementQuality);
  const reelsPerformance = clamp(computed.reelsPerformanceScore ?? ai.reelsPerformance);
  const profileConversion = clamp(computed.profileConversionScore ?? ai.profileConversion);
  const nicheClarity = clamp(ai.nicheClarity);
  const monetisationReadiness = clamp(ai.monetisationReadiness);

  const overall = clamp(
    contentConsistency * 0.2 +
      engagementQuality * 0.2 +
      reelsPerformance * 0.2 +
      profileConversion * 0.15 +
      nicheClarity * 0.15 +
      monetisationReadiness * 0.1,
  );

  return {
    overall,
    contentConsistency,
    engagementQuality,
    reelsPerformance,
    profileConversion,
    nicheClarity,
    monetisationReadiness,
  };
}
