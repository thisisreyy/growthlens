import { describe, expect, it } from "vitest";
import { checkAuditEntitlement, checkStudioEntitlement, hasActiveSubscription } from "../entitlements";

describe("checkAuditEntitlement", () => {
  it("allows one free scan per month", () => {
    const allowed = checkAuditEntitlement(
      { subscriptionStatus: "NONE", auditCredits: 0, freeScansUsedThisMonth: 0, subscriptionAuditsUsedThisMonth: 0 },
      "FREE_SCAN",
    );
    expect(allowed).toEqual({ allowed: true, source: "FREE_SCAN" });

    const denied = checkAuditEntitlement(
      { subscriptionStatus: "NONE", auditCredits: 0, freeScansUsedThisMonth: 1, subscriptionAuditsUsedThisMonth: 0 },
      "FREE_SCAN",
    );
    expect(denied.allowed).toBe(false);
  });

  it("denies full audits for free users without credits", () => {
    const decision = checkAuditEntitlement(
      { subscriptionStatus: "NONE", auditCredits: 0, freeScansUsedThisMonth: 0, subscriptionAuditsUsedThisMonth: 0 },
      "FULL_AUDIT",
    );
    expect(decision.allowed).toBe(false);
  });

  it("uses the subscription allowance first (4/month)", () => {
    const withinAllowance = checkAuditEntitlement(
      { subscriptionStatus: "ACTIVE", auditCredits: 1, freeScansUsedThisMonth: 0, subscriptionAuditsUsedThisMonth: 3 },
      "FULL_AUDIT",
    );
    expect(withinAllowance).toEqual({ allowed: true, source: "SUBSCRIPTION" });

    const exhausted = checkAuditEntitlement(
      { subscriptionStatus: "ACTIVE", auditCredits: 1, freeScansUsedThisMonth: 0, subscriptionAuditsUsedThisMonth: 4 },
      "FULL_AUDIT",
    );
    expect(exhausted).toEqual({ allowed: true, source: "CREDIT" });
  });

  it("falls back to one-off credits without a subscription", () => {
    const decision = checkAuditEntitlement(
      { subscriptionStatus: "NONE", auditCredits: 2, freeScansUsedThisMonth: 0, subscriptionAuditsUsedThisMonth: 0 },
      "FULL_AUDIT",
    );
    expect(decision).toEqual({ allowed: true, source: "CREDIT" });
  });

  it("denies a subscriber with no allowance left and no credits", () => {
    const decision = checkAuditEntitlement(
      { subscriptionStatus: "ACTIVE", auditCredits: 0, freeScansUsedThisMonth: 0, subscriptionAuditsUsedThisMonth: 4 },
      "FULL_AUDIT",
    );
    expect(decision.allowed).toBe(false);
  });
});

describe("checkStudioEntitlement", () => {
  it("subscription allowance first, then credits, then free tier", () => {
    expect(
      checkStudioEntitlement({
        subscriptionStatus: "ACTIVE",
        studioCredits: 0,
        freeStudioUsedThisMonth: 0,
        subscriptionStudioUsedThisMonth: 199,
      }),
    ).toEqual({ allowed: true, source: "SUBSCRIPTION" });

    expect(
      checkStudioEntitlement({
        subscriptionStatus: "ACTIVE",
        studioCredits: 5,
        freeStudioUsedThisMonth: 0,
        subscriptionStudioUsedThisMonth: 200,
      }),
    ).toEqual({ allowed: true, source: "CREDIT" });

    expect(
      checkStudioEntitlement({
        subscriptionStatus: "NONE",
        studioCredits: 0,
        freeStudioUsedThisMonth: 4,
        subscriptionStudioUsedThisMonth: 0,
      }),
    ).toEqual({ allowed: true, source: "FREE" });
  });

  it("denies when everything is exhausted", () => {
    const decision = checkStudioEntitlement({
      subscriptionStatus: "NONE",
      studioCredits: 0,
      freeStudioUsedThisMonth: 5,
      subscriptionStudioUsedThisMonth: 0,
    });
    expect(decision.allowed).toBe(false);
  });
});

describe("hasActiveSubscription", () => {
  it("treats ACTIVE and TRIALING as active", () => {
    expect(hasActiveSubscription("ACTIVE")).toBe(true);
    expect(hasActiveSubscription("TRIALING")).toBe(true);
    expect(hasActiveSubscription("PAST_DUE")).toBe(false);
    expect(hasActiveSubscription("NONE")).toBe(false);
  });
});
