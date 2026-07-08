import { NextResponse } from "next/server";
import { withApi, parseBody, json } from "@/lib/api";
import { trackEvent } from "@/lib/analytics";
import { requireUser, requireOwnedProfile } from "@/lib/authz";
import { db } from "@/lib/db";
import { ApiError } from "@/lib/errors";
import { getAuditEntitlement, hasActiveSubscription } from "@/lib/entitlements";
import { readIdempotencyKey, withIdempotency } from "@/lib/idempotency";
import { logger } from "@/lib/logger";
import { enforceRateLimit } from "@/lib/rate-limit";
import { generateAuditSchema } from "@/lib/validation";
import { EVENTS, inngest } from "@/inngest/client";

type Params = { id: string };

export const GET = withApi<Params>("/api/creator-profiles/[id]/audits", async (req, ctx) => {
  const user = await requireUser();
  await requireOwnedProfile(ctx.params.id, user.id);
  const audits = await db.auditReport.findMany({
    where: { creatorProfileId: ctx.params.id },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      auditType: true,
      status: true,
      overallScore: true,
      createdAt: true,
      completedAt: true,
      pdfKey: true,
    },
  });
  return json({ audits });
});

/**
 * Queue an audit (build brief §9). Requires auth, ownership, a rate-limit
 * pass, an entitlement pass and an Idempotency-Key header. Creates the
 * AuditReport as QUEUED and enqueues the background job.
 */
export const POST = withApi<Params>("/api/creator-profiles/[id]/audits", async (req, ctx) => {
  const user = await requireUser();
  const profile = await requireOwnedProfile(ctx.params.id, user.id);
  const idempotencyKey = readIdempotencyKey(req);
  const body = await parseBody(req, generateAuditSchema);

  const dbUser = await db.user.findUniqueOrThrow({
    where: { id: user.id },
    select: { subscriptionStatus: true, auditCredits: true },
  });
  const isPaid = hasActiveSubscription(dbUser.subscriptionStatus) || dbUser.auditCredits > 0;
  await enforceRateLimit(isPaid ? "auditPaid" : "auditFree", user.id);

  const entitlement = await getAuditEntitlement(user.id, body.auditType);
  if (!entitlement.allowed) {
    throw new ApiError("PAYMENT_REQUIRED", entitlement.reason);
  }

  if (body.growthGoalId) {
    const goal = await db.growthGoal.findFirst({
      where: { id: body.growthGoalId, creatorProfileId: profile.id },
    });
    if (!goal) throw new ApiError("NOT_FOUND", "Goal not found for this creator profile.");
  }

  const result = await withIdempotency(
    { key: idempotencyKey, scope: "audit.generate", userId: user.id, body },
    async () => {
      const audit = await db.auditReport.create({
        data: {
          userId: user.id,
          creatorProfileId: profile.id,
          growthGoalId: body.growthGoalId,
          auditType: body.auditType,
          status: "QUEUED",
          idempotencyKey,
        },
      });
      await inngest.send({ name: EVENTS.auditGenerate, data: { auditId: audit.id } });
      logger.info("Audit generation queued", {
        requestId: ctx.requestId,
        userId: user.id,
        auditId: audit.id,
        route: "/api/creator-profiles/[id]/audits",
      });
      trackEvent(user.id, "audit_queued", { auditId: audit.id, auditType: body.auditType });
      return { status: 202, body: { auditId: audit.id, status: "QUEUED" } };
    },
  );

  return NextResponse.json(result.body, { status: result.status });
});
