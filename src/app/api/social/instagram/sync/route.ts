import { withApi, parseBody, json } from "@/lib/api";
import { requireUser, requireOwnedProfile } from "@/lib/authz";
import { db } from "@/lib/db";
import { ApiError } from "@/lib/errors";
import { isFlagEnabled } from "@/lib/flags";
import { logger } from "@/lib/logger";
import { enforceRateLimit } from "@/lib/rate-limit";
import { instagramSyncSchema } from "@/lib/validation";
import { EVENTS, inngest } from "@/inngest/client";

/** Queues a manual insights sync for a connected Instagram account. */
export const POST = withApi("/api/social/instagram/sync", async (req, ctx) => {
  const enabled = await isFlagEnabled("ENABLE_INSTAGRAM_OAUTH");
  if (!enabled) {
    throw new ApiError("VALIDATION_ERROR", "Instagram connection is not available yet.", { status: 501 });
  }
  const user = await requireUser();
  await enforceRateLimit("mutationGeneral", user.id);

  const { creatorProfileId } = await parseBody(req, instagramSyncSchema);
  await requireOwnedProfile(creatorProfileId, user.id);

  const connection = await db.socialConnection.findFirst({
    where: { creatorProfileId, platform: "INSTAGRAM" },
  });
  if (!connection) {
    throw new ApiError("NOT_FOUND", "No Instagram connection for this profile.");
  }

  await db.socialConnection.update({ where: { id: connection.id }, data: { status: "SYNCING" } });
  await inngest.send({ name: EVENTS.instagramSync, data: { connectionId: connection.id } });

  logger.info("Instagram sync queued", { requestId: ctx.requestId, userId: user.id, connectionId: connection.id });
  return json({ status: "SYNCING" }, 202);
});

/** Disconnects Instagram from a profile and discards the stored token. */
export const DELETE = withApi("/api/social/instagram/sync", async (req, ctx) => {
  const user = await requireUser();
  await enforceRateLimit("mutationGeneral", user.id);

  const creatorProfileId = new URL(req.url).searchParams.get("profileId");
  if (!creatorProfileId) throw new ApiError("VALIDATION_ERROR", "profileId query parameter is required.");
  await requireOwnedProfile(creatorProfileId, user.id);

  const { count } = await db.socialConnection.deleteMany({
    where: { creatorProfileId, platform: "INSTAGRAM" },
  });
  if (count === 0) throw new ApiError("NOT_FOUND", "No Instagram connection for this profile.");

  logger.info("Instagram disconnected", { requestId: ctx.requestId, userId: user.id, creatorProfileId });
  return json({ disconnected: true });
});
