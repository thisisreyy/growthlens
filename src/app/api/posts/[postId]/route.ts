import { withApi, parseBody, json } from "@/lib/api";
import { requireUser, requireOwnedPost } from "@/lib/authz";
import { db } from "@/lib/db";
import { enforceRateLimit } from "@/lib/rate-limit";
import { updateContentPerformanceSchema } from "@/lib/validation";

type Params = { postId: string };

export const PATCH = withApi<Params>("/api/posts/[postId]", async (req, ctx) => {
  const user = await requireUser();
  await enforceRateLimit("mutationGeneral", user.id);
  await requireOwnedPost(ctx.params.postId, user.id);
  const body = await parseBody(req, updateContentPerformanceSchema);
  const post = await db.contentPerformance.update({ where: { id: ctx.params.postId }, data: body });
  return json({ post });
});

export const DELETE = withApi<Params>("/api/posts/[postId]", async (req, ctx) => {
  const user = await requireUser();
  await requireOwnedPost(ctx.params.postId, user.id);
  await db.contentPerformance.delete({ where: { id: ctx.params.postId } });
  return json({ deleted: true });
});
