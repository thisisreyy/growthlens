import { withApi, parseBody, json } from "@/lib/api";
import { trackEvent } from "@/lib/analytics";
import { requireUser } from "@/lib/authz";
import { db } from "@/lib/db";
import { logger } from "@/lib/logger";
import { enforceRateLimit } from "@/lib/rate-limit";
import { createCreatorProfileSchema } from "@/lib/validation";

export const GET = withApi("/api/creator-profiles", async () => {
  const user = await requireUser();
  const profiles = await db.creatorProfile.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
  });
  return json({ profiles });
});

export const POST = withApi("/api/creator-profiles", async (req, ctx) => {
  const user = await requireUser();
  await enforceRateLimit("mutationGeneral", user.id);
  const body = await parseBody(req, createCreatorProfileSchema);

  const profile = await db.creatorProfile.create({
    data: { ...body, userId: user.id },
  });

  logger.info("Creator profile created", { requestId: ctx.requestId, userId: user.id, profileId: profile.id });
  trackEvent(user.id, "creator_profile_created", { profileId: profile.id, niche: profile.niche });
  return json({ profile }, 201);
});
