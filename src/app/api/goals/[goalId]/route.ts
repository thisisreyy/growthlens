import { withApi, parseBody, json } from "@/lib/api";
import { requireUser, requireOwnedGoal } from "@/lib/authz";
import { db } from "@/lib/db";
import { enforceRateLimit } from "@/lib/rate-limit";
import { updateGrowthGoalSchema } from "@/lib/validation";

type Params = { goalId: string };

export const PATCH = withApi<Params>("/api/goals/[goalId]", async (req, ctx) => {
  const user = await requireUser();
  await enforceRateLimit("mutationGeneral", user.id);
  await requireOwnedGoal(ctx.params.goalId, user.id);
  const body = await parseBody(req, updateGrowthGoalSchema);
  const goal = await db.growthGoal.update({ where: { id: ctx.params.goalId }, data: body });
  return json({ goal });
});

export const DELETE = withApi<Params>("/api/goals/[goalId]", async (req, ctx) => {
  const user = await requireUser();
  await requireOwnedGoal(ctx.params.goalId, user.id);
  await db.growthGoal.delete({ where: { id: ctx.params.goalId } });
  return json({ deleted: true });
});
