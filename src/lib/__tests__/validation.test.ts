import { describe, expect, it } from "vitest";
import {
  checkoutSchema,
  createContentPerformanceSchema,
  createCreatorProfileSchema,
  createGrowthGoalSchema,
  createMetricsSnapshotSchema,
  generateAuditSchema,
  presignSchema,
  registerSchema,
  studioGenerateSchema,
  updateGrowthGoalSchema,
} from "../validation";

describe("createCreatorProfileSchema", () => {
  it("accepts a valid profile", () => {
    const parsed = createCreatorProfileSchema.safeParse({
      handle: "creator.handle_1",
      niche: "LIFESTYLE",
      currentFollowerCount: 2400,
    });
    expect(parsed.success).toBe(true);
  });

  it("rejects handles over 30 characters or with invalid characters", () => {
    expect(createCreatorProfileSchema.safeParse({ handle: "a".repeat(31), niche: "LIFESTYLE" }).success).toBe(false);
    expect(createCreatorProfileSchema.safeParse({ handle: "bad handle!", niche: "LIFESTYLE" }).success).toBe(false);
    expect(createCreatorProfileSchema.safeParse({ handle: "", niche: "LIFESTYLE" }).success).toBe(false);
  });

  it("rejects negative follower counts", () => {
    expect(
      createCreatorProfileSchema.safeParse({ handle: "ok", niche: "LIFESTYLE", currentFollowerCount: -1 }).success,
    ).toBe(false);
  });

  it("rejects unknown niches", () => {
    expect(createCreatorProfileSchema.safeParse({ handle: "ok", niche: "PIRATE" }).success).toBe(false);
  });
});

describe("createMetricsSnapshotSchema", () => {
  it("rejects negative metrics", () => {
    expect(createMetricsSnapshotSchema.safeParse({ avgReelReach: -5 }).success).toBe(false);
    expect(createMetricsSnapshotSchema.safeParse({ avgReelReach: 5 }).success).toBe(true);
  });
});

describe("createGrowthGoalSchema", () => {
  it("requires target > current", () => {
    expect(
      createGrowthGoalSchema.safeParse({ goalType: "FOLLOWERS", currentValue: 100, targetValue: 100 }).success,
    ).toBe(false);
    expect(
      createGrowthGoalSchema.safeParse({ goalType: "FOLLOWERS", currentValue: 100, targetValue: 200 }).success,
    ).toBe(true);
  });

  it("update variant enforces the same rule when both values are present", () => {
    expect(updateGrowthGoalSchema.safeParse({ currentValue: 100, targetValue: 50 }).success).toBe(false);
    expect(updateGrowthGoalSchema.safeParse({ targetValue: 500 }).success).toBe(true);
  });
});

describe("createContentPerformanceSchema", () => {
  it("requires a valid content type and non-negative counts", () => {
    expect(createContentPerformanceSchema.safeParse({ contentType: "REEL", reach: 100 }).success).toBe(true);
    expect(createContentPerformanceSchema.safeParse({ contentType: "TIKTOK" }).success).toBe(false);
    expect(createContentPerformanceSchema.safeParse({ contentType: "REEL", likes: -1 }).success).toBe(false);
  });
});

describe("presignSchema (file allowlist)", () => {
  const valid = {
    fileName: "insights.png",
    contentType: "image/png",
    sizeBytes: 123456,
    purpose: "INSIGHTS_SCREENSHOT",
  };

  it("accepts allowlisted types under 10MB", () => {
    expect(presignSchema.safeParse(valid).success).toBe(true);
  });

  it("rejects disallowed content types", () => {
    expect(presignSchema.safeParse({ ...valid, contentType: "application/zip" }).success).toBe(false);
    expect(presignSchema.safeParse({ ...valid, contentType: "image/gif" }).success).toBe(false);
  });

  it("rejects files over 10MB", () => {
    expect(presignSchema.safeParse({ ...valid, sizeBytes: 10 * 1024 * 1024 + 1 }).success).toBe(false);
  });
});

describe("generateAuditSchema", () => {
  it("defaults to FULL_AUDIT", () => {
    const parsed = generateAuditSchema.parse({});
    expect(parsed.auditType).toBe("FULL_AUDIT");
  });
});

describe("studioGenerateSchema", () => {
  it("requires a profile, asset type and topic", () => {
    expect(
      studioGenerateSchema.safeParse({ creatorProfileId: "p1", assetType: "REEL_SCRIPT", topic: "student life" })
        .success,
    ).toBe(true);
    expect(studioGenerateSchema.safeParse({ creatorProfileId: "p1", assetType: "REEL_SCRIPT" }).success).toBe(false);
    expect(
      studioGenerateSchema.safeParse({ creatorProfileId: "p1", assetType: "NOT_A_TYPE", topic: "x" }).success,
    ).toBe(false);
  });
});

describe("registerSchema", () => {
  it("enforces email format and password length", () => {
    expect(registerSchema.safeParse({ email: "not-an-email", password: "12345678" }).success).toBe(false);
    expect(registerSchema.safeParse({ email: "a@b.com", password: "short" }).success).toBe(false);
    expect(registerSchema.safeParse({ email: "a@b.com", password: "long-enough-pass" }).success).toBe(true);
  });
});

describe("checkoutSchema", () => {
  it("only accepts known product keys", () => {
    expect(checkoutSchema.safeParse({ productKey: "FULL_AUDIT" }).success).toBe(true);
    expect(checkoutSchema.safeParse({ productKey: "FREE" }).success).toBe(false);
  });
});
