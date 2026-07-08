import { withApi, parseBody, json } from "@/lib/api";
import { trackEvent } from "@/lib/analytics";
import { requireUser, requireOwnedProfile } from "@/lib/authz";
import { db } from "@/lib/db";
import { enforceRateLimit } from "@/lib/rate-limit";
import { createGrowthGoalSchema } from "@/lib/validation";

type Params = { id: string };

export const GET = withApi<Params>("/api/creator-profiles/[id]/goals", async (req, ctx) => {
  const user = await requireUser();
  await requireOwnedProfile(ctx.params.id, user.id);
  const goals = await db.growthGoal.findMany({
    where: { creatorProfileId: ctx.params.id },
    orderBy: [{ priority: "asc" }, { createdAt: "desc" }],
  });
  return json({ goals });
});

export const POST = withApi<Params>("/api/creator-profiles/[id]/goals", async (req, ctx) => {
  const user = await requireUser();
  await enforceRateLimit("mutationGeneral", user.id);
  await requireOwnedProfile(ctx.params.id, user.id);
  const body = await parseBody(req, createGrowthGoalSchema);
  const goal = await db.growthGoal.create({
    data: { ...body, creatorProfileId: ctx.params.id },
  });
  trackEvent(user.id, "goal_created", { profileId: ctx.params.id, goalType: goal.goalType });
  return json({ goal }, 201);
});
