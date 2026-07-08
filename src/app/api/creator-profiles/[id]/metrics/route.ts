import { withApi, parseBody, json } from "@/lib/api";
import { trackEvent } from "@/lib/analytics";
import { requireUser, requireOwnedProfile } from "@/lib/authz";
import { db } from "@/lib/db";
import { enforceRateLimit } from "@/lib/rate-limit";
import { createMetricsSnapshotSchema } from "@/lib/validation";

type Params = { id: string };

export const GET = withApi<Params>("/api/creator-profiles/[id]/metrics", async (req, ctx) => {
  const user = await requireUser();
  await requireOwnedProfile(ctx.params.id, user.id);
  const snapshots = await db.metricsSnapshot.findMany({
    where: { creatorProfileId: ctx.params.id },
    orderBy: { recordedAt: "desc" },
    take: 50,
  });
  return json({ snapshots });
});

export const POST = withApi<Params>("/api/creator-profiles/[id]/metrics", async (req, ctx) => {
  const user = await requireUser();
  await enforceRateLimit("mutationGeneral", user.id);
  await requireOwnedProfile(ctx.params.id, user.id);
  const body = await parseBody(req, createMetricsSnapshotSchema);

  const snapshot = await db.metricsSnapshot.create({
    data: { ...body, creatorProfileId: ctx.params.id },
  });
  // Keep the profile's headline follower count in sync with the latest data.
  if (body.followerCount !== undefined) {
    await db.creatorProfile.update({
      where: { id: ctx.params.id },
      data: { currentFollowerCount: body.followerCount },
    });
  }
  trackEvent(user.id, "metrics_added", { profileId: ctx.params.id });
  return json({ snapshot }, 201);
});
