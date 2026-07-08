import { withApi, parseBody, json } from "@/lib/api";
import { requireUser, requireOwnedProfile } from "@/lib/authz";
import { db } from "@/lib/db";
import { enforceRateLimit } from "@/lib/rate-limit";
import { createContentPerformanceSchema } from "@/lib/validation";

type Params = { id: string };

export const GET = withApi<Params>("/api/creator-profiles/[id]/posts", async (req, ctx) => {
  const user = await requireUser();
  await requireOwnedProfile(ctx.params.id, user.id);
  const posts = await db.contentPerformance.findMany({
    where: { creatorProfileId: ctx.params.id },
    orderBy: [{ isTopPerformer: "desc" }, { postedAt: "desc" }],
    take: 100,
  });
  return json({ posts });
});

export const POST = withApi<Params>("/api/creator-profiles/[id]/posts", async (req, ctx) => {
  const user = await requireUser();
  await enforceRateLimit("mutationGeneral", user.id);
  await requireOwnedProfile(ctx.params.id, user.id);
  const body = await parseBody(req, createContentPerformanceSchema);
  const post = await db.contentPerformance.create({
    data: { ...body, creatorProfileId: ctx.params.id },
  });
  return json({ post }, 201);
});
