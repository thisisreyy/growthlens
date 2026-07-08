import { withApi, parseBody, json } from "@/lib/api";
import { requireUser, requireOwnedProfile } from "@/lib/authz";
import { db } from "@/lib/db";
import { enforceRateLimit } from "@/lib/rate-limit";
import { updateCreatorProfileSchema } from "@/lib/validation";

type Params = { id: string };

export const GET = withApi<Params>("/api/creator-profiles/[id]", async (req, ctx) => {
  const user = await requireUser();
  const profile = await requireOwnedProfile(ctx.params.id, user.id);
  return json({ profile });
});

export const PATCH = withApi<Params>("/api/creator-profiles/[id]", async (req, ctx) => {
  const user = await requireUser();
  await enforceRateLimit("mutationGeneral", user.id);
  await requireOwnedProfile(ctx.params.id, user.id);
  const body = await parseBody(req, updateCreatorProfileSchema);
  const profile = await db.creatorProfile.update({ where: { id: ctx.params.id }, data: body });
  return json({ profile });
});

export const DELETE = withApi<Params>("/api/creator-profiles/[id]", async (req, ctx) => {
  const user = await requireUser();
  await requireOwnedProfile(ctx.params.id, user.id);
  await db.creatorProfile.delete({ where: { id: ctx.params.id } });
  return json({ deleted: true });
});
