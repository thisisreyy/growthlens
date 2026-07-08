import type { AuditType, Prisma, SubscriptionStatus } from "@prisma/client";
import { db } from "./db";
import { PLANS } from "./plans";

/**
 * Usage entitlements.
 *
 * Sources of allowance, checked in order:
 *  1. Active subscription (monthly allowance, calendar month, UTC).
 *  2. One-off purchase credits stored on the user (granted by Stripe webhook).
 *  3. Free monthly allowance (free scans / free studio generations).
 *
 * The pure `check*` functions make the policy unit-testable; the `get*`/
 * `consume*` functions bind them to the database.
 */

export const USAGE = {
  FREE_SCAN: "audit.free_scan",
  AUDIT_SUBSCRIPTION: "audit.subscription",
  AUDIT_CREDIT: "audit.credit",
  STUDIO_FREE: "studio.free",
  STUDIO_SUBSCRIPTION: "studio.subscription",
  STUDIO_CREDIT: "studio.credit",
} as const;

export type AuditSource = "SUBSCRIPTION" | "CREDIT" | "FREE_SCAN";
export type StudioSource = "SUBSCRIPTION" | "CREDIT" | "FREE";

export type AuditEntitlementInput = {
  subscriptionStatus: SubscriptionStatus;
  auditCredits: number;
  freeScansUsedThisMonth: number;
  subscriptionAuditsUsedThisMonth: number;
};

export type StudioEntitlementInput = {
  subscriptionStatus: SubscriptionStatus;
  studioCredits: number;
  freeStudioUsedThisMonth: number;
  subscriptionStudioUsedThisMonth: number;
};

export type EntitlementDecision<S extends string> =
  | { allowed: true; source: S }
  | { allowed: false; reason: string };

export function hasActiveSubscription(status: SubscriptionStatus): boolean {
  return status === "ACTIVE" || status === "TRIALING";
}

export function checkAuditEntitlement(
  input: AuditEntitlementInput,
  auditType: AuditType,
): EntitlementDecision<AuditSource> {
  if (auditType === "FREE_SCAN") {
    if (input.freeScansUsedThisMonth < PLANS.FREE.freeScansPerMonth) {
      return { allowed: true, source: "FREE_SCAN" };
    }
    return {
      allowed: false,
      reason: "You have used your free scan for this month. Upgrade for a full audit.",
    };
  }

  if (
    hasActiveSubscription(input.subscriptionStatus) &&
    input.subscriptionAuditsUsedThisMonth < PLANS.MONTHLY_PRO.auditsPerMonth
  ) {
    return { allowed: true, source: "SUBSCRIPTION" };
  }
  if (input.auditCredits > 0) {
    return { allowed: true, source: "CREDIT" };
  }
  return {
    allowed: false,
    reason: hasActiveSubscription(input.subscriptionStatus)
      ? "You have used all audits included in your plan this month."
      : "A full audit requires a purchase or an active subscription.",
  };
}

export function checkStudioEntitlement(
  input: StudioEntitlementInput,
): EntitlementDecision<StudioSource> {
  if (
    hasActiveSubscription(input.subscriptionStatus) &&
    input.subscriptionStudioUsedThisMonth < PLANS.MONTHLY_PRO.studioGenerationsPerMonth
  ) {
    return { allowed: true, source: "SUBSCRIPTION" };
  }
  if (input.studioCredits > 0) {
    return { allowed: true, source: "CREDIT" };
  }
  if (input.freeStudioUsedThisMonth < PLANS.FREE.studioGenerationsPerMonth) {
    return { allowed: true, source: "FREE" };
  }
  return {
    allowed: false,
    reason: "You have reached your AI Studio limit. Upgrade or buy an audit pack for more generations.",
  };
}

export function startOfMonthUtc(now = new Date()): Date {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
}

async function countUsage(userId: string, eventType: string, since: Date): Promise<number> {
  const agg = await db.usageEvent.aggregate({
    _sum: { quantity: true },
    where: { userId, eventType, createdAt: { gte: since } },
  });
  return agg._sum.quantity ?? 0;
}

export async function getAuditEntitlement(userId: string, auditType: AuditType) {
  const user = await db.user.findUniqueOrThrow({
    where: { id: userId },
    select: { subscriptionStatus: true, auditCredits: true },
  });
  const since = startOfMonthUtc();
  const [freeScansUsed, subscriptionAuditsUsed] = await Promise.all([
    countUsage(userId, USAGE.FREE_SCAN, since),
    countUsage(userId, USAGE.AUDIT_SUBSCRIPTION, since),
  ]);
  return checkAuditEntitlement(
    {
      subscriptionStatus: user.subscriptionStatus,
      auditCredits: user.auditCredits,
      freeScansUsedThisMonth: freeScansUsed,
      subscriptionAuditsUsedThisMonth: subscriptionAuditsUsed,
    },
    auditType,
  );
}

export async function getStudioEntitlement(userId: string) {
  const user = await db.user.findUniqueOrThrow({
    where: { id: userId },
    select: { subscriptionStatus: true, studioCredits: true },
  });
  const since = startOfMonthUtc();
  const [freeUsed, subUsed] = await Promise.all([
    countUsage(userId, USAGE.STUDIO_FREE, since),
    countUsage(userId, USAGE.STUDIO_SUBSCRIPTION, since),
  ]);
  return checkStudioEntitlement({
    subscriptionStatus: user.subscriptionStatus,
    studioCredits: user.studioCredits,
    freeStudioUsedThisMonth: freeUsed,
    subscriptionStudioUsedThisMonth: subUsed,
  });
}

/** Record consumption atomically; decrements one-off credits when used. */
export async function consumeAuditEntitlement(
  tx: Prisma.TransactionClient,
  userId: string,
  source: AuditSource,
  metadata?: Record<string, unknown>,
) {
  const eventType =
    source === "FREE_SCAN" ? USAGE.FREE_SCAN : source === "SUBSCRIPTION" ? USAGE.AUDIT_SUBSCRIPTION : USAGE.AUDIT_CREDIT;
  await tx.usageEvent.create({
    data: { userId, eventType, metadata: (metadata ?? {}) as Prisma.InputJsonValue },
  });
  if (source === "CREDIT") {
    await tx.user.update({ where: { id: userId }, data: { auditCredits: { decrement: 1 } } });
  }
}

export async function consumeStudioEntitlement(
  tx: Prisma.TransactionClient,
  userId: string,
  source: StudioSource,
  metadata?: Record<string, unknown>,
) {
  const eventType =
    source === "FREE" ? USAGE.STUDIO_FREE : source === "SUBSCRIPTION" ? USAGE.STUDIO_SUBSCRIPTION : USAGE.STUDIO_CREDIT;
  await tx.usageEvent.create({
    data: { userId, eventType, metadata: (metadata ?? {}) as Prisma.InputJsonValue },
  });
  if (source === "CREDIT") {
    await tx.user.update({ where: { id: userId }, data: { studioCredits: { decrement: 1 } } });
  }
}
