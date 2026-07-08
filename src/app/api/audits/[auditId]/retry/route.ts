import { withApi, json } from "@/lib/api";
import { requireUser, requireAuditAccess } from "@/lib/authz";
import { db } from "@/lib/db";
import { ApiError } from "@/lib/errors";
import { logger } from "@/lib/logger";
import { enforceRateLimit } from "@/lib/rate-limit";
import { EVENTS, inngest } from "@/inngest/client";

type Params = { auditId: string };

/** Owner or admin can requeue a failed audit. */
export const POST = withApi<Params>("/api/audits/[auditId]/retry", async (req, ctx) => {
  const user = await requireUser();
  await enforceRateLimit("mutationGeneral", user.id);
  const audit = await requireAuditAccess(ctx.params.auditId, user);
  if (audit.status !== "FAILED") {
    throw new ApiError("VALIDATION_ERROR", "Only failed audits can be retried.");
  }
  await db.auditReport.update({
    where: { id: audit.id },
    data: { status: "QUEUED", errorMessage: null },
  });
  await inngest.send({ name: EVENTS.auditGenerate, data: { auditId: audit.id } });
  logger.info("Audit retry queued", { requestId: ctx.requestId, userId: user.id, auditId: audit.id });
  return json({ auditId: audit.id, status: "QUEUED" }, 202);
});
