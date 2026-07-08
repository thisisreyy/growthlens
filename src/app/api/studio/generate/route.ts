import { NextResponse } from "next/server";
import type { Prisma, StudioAssetType } from "@prisma/client";
import { withApi, parseBody } from "@/lib/api";
import { getAIProvider } from "@/lib/ai";
import { trackEvent } from "@/lib/analytics";
import { requireUser, requireOwnedProfile } from "@/lib/authz";
import { db } from "@/lib/db";
import { ApiError } from "@/lib/errors";
import {
  consumeStudioEntitlement,
  getStudioEntitlement,
  hasActiveSubscription,
} from "@/lib/entitlements";
import { readIdempotencyKey, withIdempotency } from "@/lib/idempotency";
import { logger } from "@/lib/logger";
import { enforceRateLimit } from "@/lib/rate-limit";
import { studioGenerateSchema } from "@/lib/validation";

/**
 * AI Studio generation (build brief §9). Synchronous — studio assets are
 * small. Rate limited, entitlement-gated and idempotent.
 */
export const POST = withApi("/api/studio/generate", async (req, ctx) => {
  const user = await requireUser();
  const idempotencyKey = readIdempotencyKey(req);
  const body = await parseBody(req, studioGenerateSchema);

  const profile = await requireOwnedProfile(body.creatorProfileId, user.id);

  const dbUser = await db.user.findUniqueOrThrow({
    where: { id: user.id },
    select: { subscriptionStatus: true, studioCredits: true },
  });
  const isPaid = hasActiveSubscription(dbUser.subscriptionStatus) || dbUser.studioCredits > 0;
  await enforceRateLimit(isPaid ? "studioPaid" : "studioFree", user.id);

  const entitlement = await getStudioEntitlement(user.id);
  if (!entitlement.allowed) {
    throw new ApiError("PAYMENT_REQUIRED", entitlement.reason);
  }

  let auditContext: { diagnosis?: string | null; recommendedPillars?: unknown } | undefined;
  if (body.auditReportId) {
    const audit = await db.auditReport.findFirst({
      where: { id: body.auditReportId, userId: user.id },
      select: { diagnosis: true, contentPillars: true },
    });
    if (!audit) throw new ApiError("NOT_FOUND", "Audit not found.");
    auditContext = { diagnosis: audit.diagnosis, recommendedPillars: audit.contentPillars };
  }

  const result = await withIdempotency(
    { key: idempotencyKey, scope: "studio.generate", userId: user.id, body },
    async () => {
      const output = await getAIProvider().generateStudioAsset({
        assetType: body.assetType,
        topic: body.topic,
        goal: body.goal,
        tone: body.tone,
        format: body.format,
        platform: body.platform,
        creatorProfile: {
          handle: profile.handle,
          niche: profile.niche,
          targetAudience: profile.targetAudience,
          brandVoice: profile.brandVoice,
          currentFollowerCount: profile.currentFollowerCount,
        },
        auditContext,
      });

      const asset = await db.$transaction(async (tx) => {
        await consumeStudioEntitlement(tx, user.id, entitlement.source, {
          assetType: body.assetType,
        });
        return tx.studioAsset.create({
          data: {
            creatorProfileId: profile.id,
            auditReportId: body.auditReportId,
            assetType: body.assetType as StudioAssetType,
            input: body as unknown as Prisma.InputJsonValue,
            output: output as unknown as Prisma.InputJsonValue,
          },
        });
      });

      logger.info("Studio asset generated", {
        requestId: ctx.requestId,
        userId: user.id,
        assetId: asset.id,
        assetType: body.assetType,
        route: "/api/studio/generate",
      });
      trackEvent(user.id, "studio_asset_generated", { assetId: asset.id, assetType: body.assetType });
      return { status: 201, body: { studioAssetId: asset.id, output } };
    },
  );

  return NextResponse.json(result.body, { status: result.status });
});
