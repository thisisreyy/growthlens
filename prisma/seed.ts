/**
 * Seed script for local development and demos.
 * Creates a demo user, creator profile, metrics, posts, goal and a
 * completed audit report so the dashboard renders with real-shaped data.
 *
 * Never run against production: it refuses when NODE_ENV=production.
 */
import { PrismaClient, ContentType } from "@prisma/client";
import { hash } from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  if (process.env.NODE_ENV === "production") {
    throw new Error("Refusing to seed a production database.");
  }

  const passwordHash = await hash(process.env.SEED_DEMO_PASSWORD ?? "demo-password-123", 12);

  const user = await prisma.user.upsert({
    where: { email: "demo@growthlens.test" },
    update: {},
    create: {
      email: "demo@growthlens.test",
      name: "Demo Creator",
      passwordHash,
      role: "USER",
      auditCredits: 1,
      studioCredits: 20,
    },
  });

  const admin = await prisma.user.upsert({
    where: { email: "admin@growthlens.test" },
    update: {},
    create: {
      email: "admin@growthlens.test",
      name: "GrowthLens Admin",
      passwordHash,
      role: "ADMIN",
    },
  });

  const existing = await prisma.creatorProfile.findFirst({ where: { userId: user.id } });
  if (existing) {
    console.log("Seed data already present, skipping.");
    return;
  }

  const profile = await prisma.creatorProfile.create({
    data: {
      userId: user.id,
      handle: "demo.creator",
      displayName: "Demo Creator",
      niche: "STUDENT_LIFE",
      primaryContentType: "REEL",
      location: "Manchester, UK",
      targetAudience: "UK university students",
      brandVoice: "funny, chaotic, honest",
      bio: "Uni life, badly organised. New Reels every week.",
      currentFollowerCount: 2400,
      monetisationStatus: "Not monetised yet",
      primaryGoal: "Reach 10,000 followers",
      weeklyContentCapacity: 6,
    },
  });

  await prisma.metricsSnapshot.create({
    data: {
      creatorProfileId: profile.id,
      followerCount: 2400,
      followerCount30dAgo: 2220,
      followerCount90dAgo: 1900,
      avgReelReach: 3100,
      avgPostReach: 900,
      avgStoryViews: 350,
      avgLikes: 210,
      avgComments: 14,
      avgShares: 9,
      avgSaves: 22,
      postsPerWeek: 3,
      reelsPerWeek: 2,
      carouselsPerWeek: 0.5,
      storiesPerWeek: 4,
      profileVisits30d: 1900,
      accountsReached30d: 24500,
      accountsEngaged30d: 2100,
    },
  });

  const topPosts = [
    {
      hook: "Things nobody tells you before moving into halls",
      caption: "POV: week one of uni. Save this for results day.",
      topicPillar: "Uni survival",
      reach: 18400,
      likes: 1410,
      comments: 86,
      saves: 320,
      shares: 240,
      followerGain: 95,
    },
    {
      hook: "I tried living on £20 a week so you don't have to",
      caption: "Budget week: the aftermath.",
      topicPillar: "Student budgeting",
      reach: 12100,
      likes: 980,
      comments: 54,
      saves: 410,
      shares: 130,
      followerGain: 60,
    },
    {
      hook: "Rating every study spot on campus",
      caption: "The library at 2am hits different.",
      topicPillar: "Campus life",
      reach: 9800,
      likes: 760,
      comments: 41,
      saves: 280,
      shares: 90,
      followerGain: 41,
    },
  ];
  const bottomPosts = [
    {
      hook: "My morning routine",
      caption: "Morning routine reel #aesthetic",
      topicPillar: "Lifestyle",
      reach: 610,
      likes: 45,
      comments: 2,
      saves: 3,
      shares: 1,
      followerGain: 0,
    },
    {
      hook: "Get ready with me",
      caption: "GRWM for lectures",
      topicPillar: "Lifestyle",
      reach: 540,
      likes: 38,
      comments: 1,
      saves: 2,
      shares: 0,
      followerGain: 0,
    },
  ];

  for (const [i, p] of topPosts.entries()) {
    await prisma.contentPerformance.create({
      data: {
        creatorProfileId: profile.id,
        contentType: ContentType.REEL,
        postedAt: new Date(Date.now() - (i + 1) * 6 * 24 * 60 * 60 * 1000),
        isTopPerformer: true,
        ...p,
      },
    });
  }
  for (const [i, p] of bottomPosts.entries()) {
    await prisma.contentPerformance.create({
      data: {
        creatorProfileId: profile.id,
        contentType: ContentType.REEL,
        postedAt: new Date(Date.now() - (i + 4) * 8 * 24 * 60 * 60 * 1000),
        isBottomPerformer: true,
        ...p,
      },
    });
  }

  const goal = await prisma.growthGoal.create({
    data: {
      creatorProfileId: profile.id,
      goalType: "FOLLOWERS",
      currentValue: 2400,
      targetValue: 10000,
      priority: 1,
      weeklyCapacity: 6,
      preferredFormats: ["REEL", "CAROUSEL"],
    },
  });

  await prisma.auditReport.create({
    data: {
      userId: user.id,
      creatorProfileId: profile.id,
      growthGoalId: goal.id,
      auditType: "FULL_AUDIT",
      status: "COMPLETED",
      startedAt: new Date(Date.now() - 90_000),
      completedAt: new Date(),
      overallScore: 58,
      contentConsistencyScore: 52,
      engagementQualityScore: 71,
      reelsPerformanceScore: 64,
      profileConversionScore: 44,
      nicheClarityScore: 55,
      monetisationReadinessScore: 38,
      executiveSummary:
        "A promising student-life account with strong engagement on relatable Reels, held back by inconsistent posting and a profile that does not convert visits into follows.",
      diagnosis:
        "Growth is limited by posting consistency and profile conversion rather than content quality. Top Reels significantly outperform the follower base, which suggests untapped reach. Lifestyle-adjacent content underperforms and dilutes the niche.",
      strengths: [
        "Relatable university-specific hooks outperform follower count by 4-7x reach",
        "High save and share rates on budgeting content",
      ],
      weaknesses: [
        "Posting frequency fluctuates between 1 and 4 posts per week",
        "Bio lacks a clear promise or call to action",
      ],
      bottlenecks: [
        {
          bottleneck: "Profile conversion",
          evidence: "1,900 profile visits in 30 days converted to roughly 180 new followers",
          severity: "high",
          fix: "Rewrite the bio around a specific promise and pin the three best-performing Reels.",
        },
      ],
      timelineProjection: {
        goal: "Reach 10000 followers",
        currentValue: 2400,
        targetValue: 10000,
        gap: 7600,
        currentPace: { monthlyGain: 180, estimatedMonths: 42 },
        conservative: { monthlyGain: 350, estimatedMonths: 22, assumptions: ["improve consistency", "slightly better hooks"] },
        realistic: { monthlyGain: 850, estimatedMonths: 9, assumptions: ["5 Reels/week", "2 carousels/week", "weekly testing"] },
        aggressive: { monthlyGain: 1800, estimatedMonths: 5, assumptions: ["daily Reels", "collabs", "breakout posts"] },
        confidence: "medium",
      },
      actionPlan14Days: Array.from({ length: 14 }, (_, i) => ({
        day: i + 1,
        task: i % 2 === 0 ? "Post a niche Reel using a proven hook pattern" : "Engage 20 minutes with target audience accounts",
        format: i % 2 === 0 ? "REEL" : "ENGAGEMENT",
        example: "Things nobody tells you about [specific uni situation]",
        successMetric: i % 2 === 0 ? "Reach above 3,000" : "10 meaningful replies",
      })),
      contentExamples: {
        hooks: [
          "Things nobody tells you before your first uni exam season",
          "I tracked every penny I spent in freshers week",
        ],
        reelScripts: [],
        carouselOutlines: [],
        storyIdeas: ["Poll: library or bed? Vote and watch the chaos"],
      },
      aiStudioPrompts: {
        videoPrompts: ["Handheld POV walking into a chaotic student kitchen, morning light, comedic timing"],
        imagePrompts: ["Flat-lay of a student budget meal plan, bold text overlay space at the top"],
        editingInstructions: ["Cut on beat every 1.5 seconds for the first 3 clips, hard zoom on the punchline"],
      },
    },
  });

  console.log(`Seeded demo user ${user.email}, admin ${admin.email}, profile @${profile.handle}.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
