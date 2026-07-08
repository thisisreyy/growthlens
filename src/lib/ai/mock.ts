import type {
  AIProvider,
  AuditAiOutput,
  AuditInput,
  StudioAssetInput,
  StudioOutput,
} from "./types";

/**
 * Deterministic mock provider for local development and tests (AI_PROVIDER=mock).
 * Output is derived only from the supplied input - no network, no cost.
 */
export class MockProvider implements AIProvider {
  readonly name = "mock";

  async generateAudit(input: AuditInput): Promise<AuditAiOutput> {
    const handle = input.creatorProfile.handle;
    const niche = input.creatorProfile.niche.toLowerCase().replace(/_/g, " ");
    const cm = input.computedMetrics;
    const limitations: string[] = [];
    if (cm.engagementRate === undefined) limitations.push("No engagement data supplied; engagement quality is estimated.");
    if (cm.monthlyFollowerGrowth === undefined) limitations.push("No historical follower counts supplied; growth pace unknown.");
    if (!input.topPosts.length) limitations.push("No top posts supplied; content pattern analysis is limited.");

    const base = (fallback: number, computed?: number) => computed ?? fallback;

    return {
      scores: {
        overall: 55,
        contentConsistency: base(50, cm.consistencyScore),
        engagementQuality: base(55, cm.engagementQualityScore),
        reelsPerformance: base(50, cm.reelsPerformanceScore),
        profileConversion: base(45, cm.profileConversionScore),
        nicheClarity: input.creatorProfile.bio ? 60 : 40,
        monetisationReadiness: 40,
      },
      executiveSummary: `[Mock audit] @${handle} shows workable fundamentals in the ${niche} niche. The clearest lever is consistency and stronger hooks on Reels.`,
      diagnosis: `[Mock audit] Based on the supplied data, growth for @${handle} is constrained more by cadence and profile conversion than by content quality. This is placeholder analysis from the mock AI provider - configure AI_PROVIDER=anthropic or openai for real audits.`,
      strengths: ["Clear niche focus", "Existing audience engagement to build on"],
      weaknesses: ["Inconsistent posting cadence", "Bio lacks a direct call to action"],
      bottlenecks: [
        {
          bottleneck: "Posting consistency",
          evidence: `postsPerWeek=${input.metrics.postsPerWeek ?? "unknown"}`,
          severity: "high",
          fix: "Commit to a fixed weekly schedule matched to your stated capacity.",
        },
      ],
      topContentPatterns: ["Relatable niche-specific hooks outperform general content"],
      weakContentPatterns: ["Generic lifestyle content underperforms the niche average"],
      recommendedContentPillars: [
        {
          pillar: `${niche} tips`,
          rationale: "Educational content earns saves and shares, which drive reach.",
          exampleIdeas: [`3 things nobody tells you about ${niche}`, `The ${niche} mistake everyone makes`],
        },
        {
          pillar: "Behind the scenes",
          rationale: "Builds parasocial connection and comment depth.",
          exampleIdeas: ["A day in the life", "What this actually costs"],
        },
      ],
      scenarioAssumptions: {
        conservative: ["improve consistency", "slightly better hooks"],
        realistic: ["4-5 Reels per week", "weekly hook testing", "bio rewritten with a clear promise"],
        aggressive: ["near-daily Reels", "collaborations", "doubling down on breakout formats"],
      },
      actionPlan14Days: Array.from({ length: 14 }, (_, i) => ({
        day: i + 1,
        task:
          i % 3 === 0
            ? `Post a ${niche} Reel using a proven hook pattern`
            : i % 3 === 1
              ? "Engage 20 minutes with target-audience accounts"
              : "Post a story with an interactive poll",
        format: i % 3 === 0 ? "REEL" : i % 3 === 1 ? "ENGAGEMENT" : "STORY",
        example: `Things nobody tells you about ${niche}`,
        successMetric: i % 3 === 0 ? "Reach above your current Reel average" : "10 meaningful interactions",
      })),
      contentExamples: {
        hooks: [
          `Things nobody tells you about ${niche}`,
          `I tried the viral ${niche} trend so you don't have to`,
          `The ${niche} mistake costing you followers`,
          `POV: your first year in ${niche}`,
        ],
        reelScripts: [
          {
            title: `The honest ${niche} breakdown`,
            hook: `Things nobody tells you about ${niche}`,
            script:
              "Open on the hook (0-2s). Deliver three rapid-fire points with cutaways (3-20s). Close with a question to drive comments (21-28s).",
            shotList: ["Talking head close-up", "B-roll of the process", "Text overlay punchline"],
            caption: `The truth about ${niche} - save this for later.`,
            cta: "Follow for more honest takes.",
          },
        ],
        carouselOutlines: [
          {
            title: `5 ${niche} lessons I learned the hard way`,
            slides: ["Lesson 1", "Lesson 2", "Lesson 3", "Lesson 4", "Lesson 5", "CTA slide"],
            caption: "Which one hit hardest? Tell me below.",
          },
        ],
        storyIdeas: ["Poll: which topic next?", "Behind the scenes of today's post", "Q&A sticker on your niche"],
      },
      aiStudioPrompts: {
        videoPrompts: [
          `Handheld POV walking through a ${niche} scene, natural light, quick cuts, energetic mood`,
        ],
        imagePrompts: [
          `Flat-lay themed around ${niche}, soft daylight, negative space at the top for a text overlay`,
        ],
        editingInstructions: ["Cut on beat every 1.5 seconds for the first three clips, hard zoom on the punchline"],
      },
      dataLimitations: limitations,
      disclaimer:
        "GrowthLens provides analytics, estimates and content recommendations. It does not guarantee follower growth, revenue, brand deals, platform reach, or account performance.",
    };
  }

  async generateStudioAsset(input: StudioAssetInput): Promise<StudioOutput> {
    const topic = input.topic;
    return {
      title: `[Mock] ${input.assetType.replace(/_/g, " ").toLowerCase()} - ${topic}`,
      primary: `[Mock ${input.assetType}] A ready-to-use asset about "${topic}" in a ${input.tone ?? "brand-appropriate"} tone. Configure a real AI provider for production output.`,
      variations: [
        `Variation 1 for ${topic}`,
        `Variation 2 for ${topic}`,
        `Variation 3 for ${topic}`,
      ],
      usageTips: ["Post within your audience's active hours", "Test two variations and keep the winner"],
    };
  }
}
