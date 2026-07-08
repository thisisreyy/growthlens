import { z } from "zod";
import { withApi, parseBody, json } from "@/lib/api";
import { requireAdmin } from "@/lib/authz";
import { FLAG_KEYS, getAllFlags, setFlag } from "@/lib/flags";
import { logger } from "@/lib/logger";

const toggleSchema = z.object({
  key: z.enum(FLAG_KEYS),
  enabled: z.boolean(),
});

export const GET = withApi("/api/admin/flags", async () => {
  await requireAdmin();
  return json({ flags: await getAllFlags() });
});

export const POST = withApi("/api/admin/flags", async (req, ctx) => {
  const admin = await requireAdmin();
  const body = await parseBody(req, toggleSchema);
  await setFlag(body.key, body.enabled);
  logger.info("Feature flag toggled", {
    requestId: ctx.requestId,
    userId: admin.id,
    flag: body.key,
    enabled: body.enabled,
  });
  return json({ flags: await getAllFlags() });
});
